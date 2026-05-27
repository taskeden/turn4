'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'

export interface DriverRow {
  first_name: string
  last_name: string
  car_number: string
  city: string
  state: string
  color: string
}

export interface ImportResult {
  imported: number
  skipped: number
  errors: string[]
}

export async function importDrivers(rows: DriverRow[]): Promise<ImportResult> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()

  let imported = 0
  let skipped = 0
  const errors: string[] = []

  for (const row of rows) {
    const firstName = row.first_name?.trim()
    const lastName = row.last_name?.trim()
    if (!firstName || !lastName) {
      skipped++
      continue
    }

    const { data: driver, error: driverError } = await supabase
      .from('drivers')
      .insert({
        first_name: firstName,
        last_name: lastName,
        city: row.city?.trim() || null,
        state: row.state?.trim() || null,
        is_active: true,
        is_claimed: false,
        avatar_url: null,
        date_of_birth: null,
      })
      .select('id')
      .single()

    if (driverError || !driver) {
      errors.push(`${firstName} ${lastName}: ${driverError?.message ?? 'unknown error'}`)
      continue
    }

    if (row.car_number?.trim()) {
      await supabase.from('cars').insert({
        driver_id: driver.id,
        car_number: row.car_number.trim(),
        color: row.color?.trim() || null,
        is_primary: true,
        is_active: true,
      })
    }

    await supabase.from('driver_track_history').insert({
      driver_id: driver.id,
      tenant_id: tenantId,
      starts: 0,
      wins: 0,
    })

    imported++
  }

  return { imported, skipped, errors }
}

export interface StandingsRow {
  first_name: string
  last_name: string
  car_number: string
  position: string
  points_total: string
  wins: string
  starts: string
}

export async function importStandings(rows: StandingsRow[], programId: string): Promise<ImportResult> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()

  // Verify program belongs to this tenant
  const { data: program } = await supabase
    .from('points_programs')
    .select('id, series(tenant_id)')
    .eq('id', programId)
    .single()

  const seriesRaw = (program as Record<string, unknown> | null)?.series as unknown
  const seriesArr = Array.isArray(seriesRaw) ? seriesRaw : seriesRaw ? [seriesRaw] : []
  const series = (seriesArr[0] ?? null) as Record<string, unknown> | null
  if (!series || series.tenant_id !== tenantId) {
    return { imported: 0, skipped: 0, errors: ['Unauthorized or program not found'] }
  }

  let imported = 0
  let skipped = 0
  const errors: string[] = []

  for (const row of rows) {
    const firstName = row.first_name?.trim()
    const lastName = row.last_name?.trim()
    if (!firstName || !lastName) { skipped++; continue }

    // Find or create driver
    let driverId: string
    const { data: existing } = await supabase
      .from('drivers')
      .select('id')
      .ilike('first_name', firstName)
      .ilike('last_name', lastName)
      .limit(1)

    if (existing && existing.length > 0) {
      driverId = existing[0].id
    } else {
      const { data: newDriver, error: driverError } = await supabase
        .from('drivers')
        .insert({ first_name: firstName, last_name: lastName, is_active: true, is_claimed: false, avatar_url: null, date_of_birth: null })
        .select('id')
        .single()
      if (driverError || !newDriver) {
        errors.push(`${firstName} ${lastName}: ${driverError?.message ?? 'unknown error'}`)
        continue
      }
      driverId = newDriver.id

      if (row.car_number?.trim()) {
        await supabase.from('cars').insert({ driver_id: driverId, car_number: row.car_number.trim(), is_primary: true, is_active: true })
      }
    }

    const pos = parseInt(row.position) || null
    const pts = parseInt(row.points_total) || 0
    const wins = parseInt(row.wins) || 0
    const starts = parseInt(row.starts) || 0
    const leaderPts = rows[0] ? (parseInt(rows[0].points_total) || 0) : pts

    const { error: upsertError } = await supabase.from('points_standings').upsert({
      points_program_id: programId,
      driver_id: driverId,
      tenant_id: tenantId,
      position: pos,
      points_total: pts,
      wins,
      starts,
      top5s: 0,
      top10s: 0,
      points_behind_leader: leaderPts - pts,
    } as object, { onConflict: 'points_program_id,driver_id' })

    if (upsertError) {
      errors.push(`${firstName} ${lastName}: ${upsertError.message}`)
      continue
    }

    imported++
  }

  return { imported, skipped, errors }
}
