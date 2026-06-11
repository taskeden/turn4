'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'

export async function saveSeason(formData: FormData): Promise<{ error?: string; seriesId?: string }> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()

  const seriesId = formData.get('series_id') as string | null
  const name = formData.get('name') as string
  const year = parseInt(formData.get('year') as string) || new Date().getFullYear()
  const totalRounds = parseInt(formData.get('total_rounds') as string) || null
  const description = formData.get('description') as string
  const classId = formData.get('class_id') as string
  const pointsJson = formData.get('points_structure') as string

  if (!name) return { error: 'Season name is required' }
  if (!classId) return { error: 'A racing class is required' }

  let points_structure: Record<string, number> | null = null
  if (pointsJson) {
    try {
      points_structure = JSON.parse(pointsJson)
    } catch {
      return { error: 'Invalid points structure' }
    }
  }

  let finalSeriesId = seriesId

  if (seriesId) {
    const { error } = await supabase
      .from('series')
      .update({
        name,
        year,
        total_rounds: totalRounds,
        description: description || null,
        is_active: true,
      } as object)
      .eq('id', seriesId)
      .eq('tenant_id', tenantId)
    if (error) return { error: error.message }
  } else {
    const { data, error } = await supabase
      .from('series')
      .insert({
        tenant_id: tenantId,
        name,
        year,
        total_rounds: totalRounds,
        description: description || null,
        is_active: true,
      } as object)
      .select('id')
      .single()
    if (error) return { error: error.message }
    finalSeriesId = data.id
  }

  // Upsert points program for this class
  const { data: existing } = await supabase
    .from('points_programs')
    .select('id')
    .eq('series_id', finalSeriesId!)
    .eq('class_id', classId)
    .maybeSingle()

  const programName = `${year} ${name}`

  if (existing) {
    await supabase
      .from('points_programs')
      .update({ name: programName, points_structure } as object)
      .eq('id', existing.id)
  } else {
    await supabase
      .from('points_programs')
      .insert({
        series_id: finalSeriesId!,
        class_id: classId,
        name: programName,
        points_structure,
      } as object)
  }

  revalidatePath('/points')
  return { seriesId: finalSeriesId! }
}

export async function recalculateStandings(): Promise<{ error?: string; updated?: number }> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()
  const year = new Date().getFullYear()

  const { data: programs } = await supabase
    .from('points_programs')
    .select('id, series(tenant_id, year, is_active)')
    .eq('series.tenant_id', tenantId)
    .eq('series.year', year)
    .eq('series.is_active', true)

  if (!programs?.length) return { error: 'No active season configured for this year' }

  let updated = 0
  for (const prog of programs) {
    const seriesRaw = prog.series as unknown
    const seriesArr = Array.isArray(seriesRaw) ? seriesRaw : seriesRaw ? [seriesRaw] : []
    const series = (seriesArr[0] ?? null) as Record<string, unknown> | null
    if (!series) continue
    const programId = prog.id as string

    // Replicate the rebuild logic inline (can't import from race-night without circular dep)
    const classId = (prog as Record<string, unknown>).class_id as string | undefined
    const seriesTenantId = series.tenant_id as string
    const seriesYear = series.year as number
    const yearStart = `${seriesYear}-01-01`
    const yearEnd = `${seriesYear}-12-31`

    const { data: eventClassRows } = await supabase
      .from('event_classes')
      .select('id, events(id, event_date, status)')
      .eq('class_id', classId ?? '')
      .eq('tenant_id', seriesTenantId)

    const validIds = (eventClassRows ?? [])
      .filter(ec => {
        const evRaw = ec.events as unknown
        const evArr = Array.isArray(evRaw) ? evRaw : evRaw ? [evRaw] : []
        const ev = (evArr[0] ?? null) as Record<string, unknown> | null
        if (!ev) return false
        const d = ev.event_date as string | null
        return ev.status === 'completed' && d && d >= yearStart && d <= yearEnd
      })
      .map(ec => ec.id as string)

    if (!validIds.length) continue

    const { data: featureRaces } = await supabase
      .from('races')
      .select('id')
      .in('event_class_id', validIds)
      .eq('race_type', 'feature')
      .eq('race_status', 'completed')

    if (!featureRaces?.length) continue

    const raceIds = featureRaces.map(r => (r as Record<string, unknown>).id as string)

    const { data: allResults } = await supabase
      .from('results')
      .select('driver_id, finishing_position, points_earned, is_official')
      .in('race_id', raceIds)
      .eq('is_official', true)

    if (!allResults?.length) continue

    const driverMap = new Map<string, { points_total: number; wins: number; top5s: number; top10s: number; starts: number }>()
    for (const result of allResults) {
      const driverId = result.driver_id as string
      if (!driverId) continue
      const pos = result.finishing_position as number | null
      const pts = (result.points_earned as number) ?? 0
      const e = driverMap.get(driverId) ?? { points_total: 0, wins: 0, top5s: 0, top10s: 0, starts: 0 }
      driverMap.set(driverId, {
        points_total: e.points_total + pts,
        wins: e.wins + (pos === 1 ? 1 : 0),
        top5s: e.top5s + (pos != null && pos <= 5 ? 1 : 0),
        top10s: e.top10s + (pos != null && pos <= 10 ? 1 : 0),
        starts: e.starts + 1,
      })
    }

    const sorted = [...driverMap.entries()].sort((a, b) => b[1].points_total - a[1].points_total)
    const leaderPts = sorted[0]?.[1].points_total ?? 0

    for (let i = 0; i < sorted.length; i++) {
      const [driverId, stats] = sorted[i]
      await supabase.from('points_standings').upsert({
        points_program_id: programId,
        driver_id: driverId,
        tenant_id: seriesTenantId,
        position: i + 1,
        points_total: stats.points_total,
        wins: stats.wins,
        top5s: stats.top5s,
        top10s: stats.top10s,
        starts: stats.starts,
        points_behind_leader: leaderPts - stats.points_total,
      } as object, { onConflict: 'points_program_id,driver_id' })
    }

    updated++
  }

  revalidatePath('/points')
  return { updated }
}

export async function recalculateStandingsForTenant(tenantId: string): Promise<{ error?: string; updated?: number }> {
  const supabase = createAdminClient()
  const year = new Date().getFullYear()

  const { data: programs } = await supabase
    .from('points_programs')
    .select('id, series(tenant_id, year, is_active)')
    .eq('series.tenant_id', tenantId)
    .eq('series.year', year)
    .eq('series.is_active', true)

  if (!programs?.length) return { error: 'No active season configured for this year' }

  let updated = 0
  for (const prog of programs) {
    const seriesRaw = prog.series as unknown
    const seriesArr = Array.isArray(seriesRaw) ? seriesRaw : seriesRaw ? [seriesRaw] : []
    const series = (seriesArr[0] ?? null) as Record<string, unknown> | null
    if (!series) continue
    const programId = prog.id as string

    const classId = (prog as Record<string, unknown>).class_id as string | undefined
    const seriesTenantId = series.tenant_id as string
    const seriesYear = series.year as number
    const yearStart = `${seriesYear}-01-01`
    const yearEnd = `${seriesYear}-12-31`

    const { data: eventClassRows } = await supabase
      .from('event_classes')
      .select('id, events(id, event_date, status)')
      .eq('class_id', classId ?? '')
      .eq('tenant_id', seriesTenantId)

    const validIds = (eventClassRows ?? [])
      .filter(ec => {
        const evRaw = ec.events as unknown
        const evArr = Array.isArray(evRaw) ? evRaw : evRaw ? [evRaw] : []
        const ev = (evArr[0] ?? null) as Record<string, unknown> | null
        if (!ev) return false
        const d = ev.event_date as string | null
        return ev.status === 'completed' && d && d >= yearStart && d <= yearEnd
      })
      .map(ec => ec.id as string)

    if (!validIds.length) continue

    const { data: featureRaces } = await supabase
      .from('races')
      .select('id')
      .in('event_class_id', validIds)
      .eq('race_type', 'feature')
      .eq('race_status', 'completed')

    if (!featureRaces?.length) continue

    const raceIds = featureRaces.map(r => (r as Record<string, unknown>).id as string)

    const { data: allResults } = await supabase
      .from('results')
      .select('driver_id, finishing_position, points_earned, is_official')
      .in('race_id', raceIds)
      .eq('is_official', true)

    if (!allResults?.length) continue

    const driverMap = new Map<string, { points_total: number; wins: number; top5s: number; top10s: number; starts: number }>()
    for (const result of allResults) {
      const driverId = result.driver_id as string
      if (!driverId) continue
      const pos = result.finishing_position as number | null
      const pts = (result.points_earned as number) ?? 0
      const e = driverMap.get(driverId) ?? { points_total: 0, wins: 0, top5s: 0, top10s: 0, starts: 0 }
      driverMap.set(driverId, {
        points_total: e.points_total + pts,
        wins: e.wins + (pos === 1 ? 1 : 0),
        top5s: e.top5s + (pos != null && pos <= 5 ? 1 : 0),
        top10s: e.top10s + (pos != null && pos <= 10 ? 1 : 0),
        starts: e.starts + 1,
      })
    }

    const sorted = [...driverMap.entries()].sort((a, b) => b[1].points_total - a[1].points_total)
    const leaderPts = sorted[0]?.[1].points_total ?? 0

    for (let i = 0; i < sorted.length; i++) {
      const [driverId, stats] = sorted[i]
      await supabase.from('points_standings').upsert({
        points_program_id: programId,
        driver_id: driverId,
        tenant_id: seriesTenantId,
        position: i + 1,
        points_total: stats.points_total,
        wins: stats.wins,
        top5s: stats.top5s,
        top10s: stats.top10s,
        starts: stats.starts,
        points_behind_leader: leaderPts - stats.points_total,
      } as object, { onConflict: 'points_program_id,driver_id' })
    }

    updated++
  }

  revalidatePath('/points')
  return { updated }
}

export async function deactivateSeason(seriesId: string): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()

  const cookieStore = await cookies()
  const role = cookieStore.get('user_role')?.value
  if (role !== 'track_admin' && role !== 'super_admin') {
    return { error: 'Unauthorized' }
  }

  const { error } = await supabase
    .from('series')
    .update({ is_active: false } as object)
    .eq('id', seriesId)
    .eq('tenant_id', tenantId)

  if (error) return { error: error.message }
  revalidatePath('/points')
  return {}
}
