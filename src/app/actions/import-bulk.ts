'use server'

import { createAdminClient, createClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { logActivity } from '@/lib/activity'

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ColumnMap {
  [turnField: string]: string  // turnField -> CSV header
}

export interface RawRow {
  [header: string]: string
}

export interface DriverImportRow {
  first_name: string
  last_name: string
  car_number: string
  car_color: string
  city: string
  state: string
  claim_email: string
}

export interface ResultImportRow {
  finishing_position: string
  driver_first_name: string
  driver_last_name: string
  car_number: string
  class_name: string
  laps_completed: string
  points_earned: string
}

export interface PreviewLine {
  row: number
  text: string
  status: 'create' | 'match' | 'error'
}

export interface ImportPreview {
  jobId: string
  kind: 'drivers' | 'events_results'
  willCreate: number
  willMatch: number
  willError: number
  lines: PreviewLine[]
  // events_results only
  eventName?: string
  eventDate?: string
  classNames?: string[]
}

export interface CommitResult {
  created: number
  matched: number
  errors: string[]
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function normalize(s: string): string {
  return (s ?? '').toLowerCase().trim().replace(/\s+/g, ' ')
}

function applyMap(row: RawRow, map: ColumnMap, field: string): string {
  const header = map[field]
  if (!header) return ''
  return (row[header] ?? '').trim()
}

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

// ─── Preview ─────────────────────────────────────────────────────────────────

export async function previewDriverImport(
  rows: RawRow[],
  columnMap: ColumnMap,
  filename?: string,
): Promise<{ preview?: ImportPreview; error?: string }> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()
  const authClient = await createClient()
  const { data: { user } } = await authClient.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  // Fetch existing drivers (name+car dedupe)
  const { data: existingDrivers } = await supabase
    .from('drivers')
    .select('id, first_name, last_name, cars(car_number)')

  type ExistingDriver = { id: string; first_name: string; last_name: string; cars: { car_number: string }[] }
  const existingMap = new Map<string, string>()
  for (const d of (existingDrivers ?? []) as ExistingDriver[]) {
    const cars = d.cars ?? []
    const carNum = cars[0]?.car_number ?? ''
    const key = `${normalize(d.first_name)} ${normalize(d.last_name)}|${normalize(carNum)}`
    existingMap.set(key, d.id)
    // Also key without car number for fallback
    existingMap.set(`${normalize(d.first_name)} ${normalize(d.last_name)}|`, d.id)
  }

  const lines: PreviewLine[] = []
  let willCreate = 0; let willMatch = 0; let willError = 0

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    const firstName = applyMap(row, columnMap, 'first_name')
    const lastName = applyMap(row, columnMap, 'last_name')
    const carNum = applyMap(row, columnMap, 'car_number')

    if (!firstName && !lastName) {
      willError++
      lines.push({ row: i + 2, text: `Row ${i + 2}: missing name`, status: 'error' })
      continue
    }

    const key = `${normalize(firstName)} ${normalize(lastName)}|${normalize(carNum)}`
    const keyNoNum = `${normalize(firstName)} ${normalize(lastName)}|`

    if (existingMap.has(key) || existingMap.has(keyNoNum)) {
      willMatch++
      lines.push({ row: i + 2, text: `${firstName} ${lastName}${carNum ? ` #${carNum}` : ''} — matches existing`, status: 'match' })
    } else {
      willCreate++
      lines.push({ row: i + 2, text: `${firstName} ${lastName}${carNum ? ` #${carNum}` : ''} — will be created`, status: 'create' })
    }
  }

  // Create import_jobs row
  const summary = { willCreate, willMatch, willError, total: rows.length }
  const { data: job } = await supabase.from('import_jobs').insert({
    tenant_id: tenantId,
    uploaded_by: user.id,
    kind: 'drivers',
    filename: filename ?? null,
    status: 'previewed',
    column_map: columnMap as object,
    summary: summary as object,
  } as object).select('id').single()

  return {
    preview: {
      jobId: (job?.id as string) ?? '',
      kind: 'drivers',
      willCreate,
      willMatch,
      willError,
      lines: lines.slice(0, 100),
    }
  }
}

export async function commitDriverImport(
  rows: RawRow[],
  columnMap: ColumnMap,
  jobId: string,
): Promise<CommitResult> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()

  const { data: existingDrivers } = await supabase
    .from('drivers')
    .select('id, first_name, last_name, cars(car_number)')

  type ExistingDriver = { id: string; first_name: string; last_name: string; cars: { car_number: string }[] }
  const existingMap = new Map<string, string>()
  for (const d of (existingDrivers ?? []) as ExistingDriver[]) {
    const cars = d.cars ?? []
    const carNum = cars[0]?.car_number ?? ''
    existingMap.set(`${normalize(d.first_name)} ${normalize(d.last_name)}|${normalize(carNum)}`, d.id)
    existingMap.set(`${normalize(d.first_name)} ${normalize(d.last_name)}|`, d.id)
  }

  let created = 0; let matched = 0
  const errors: string[] = []

  for (const row of rows) {
    const firstName = applyMap(row, columnMap, 'first_name')
    const lastName = applyMap(row, columnMap, 'last_name')
    const carNum = applyMap(row, columnMap, 'car_number')
    const carColor = applyMap(row, columnMap, 'car_color') || null
    const city = applyMap(row, columnMap, 'city') || null
    const state = applyMap(row, columnMap, 'state') || null
    const claimEmail = applyMap(row, columnMap, 'claim_email') || null

    if (!firstName && !lastName) continue

    const key = `${normalize(firstName)} ${normalize(lastName)}|${normalize(carNum)}`
    const keyNoNum = `${normalize(firstName)} ${normalize(lastName)}|`

    if (existingMap.has(key) || existingMap.has(keyNoNum)) {
      matched++
      continue
    }

    const { data: driver, error: dErr } = await supabase
      .from('drivers')
      .insert({
        first_name: firstName,
        last_name: lastName,
        city,
        state,
        is_active: true,
        is_claimed: false,
        claim_email: claimEmail,
      } as object)
      .select('id')
      .single()

    if (dErr || !driver) {
      errors.push(`${firstName} ${lastName}: ${dErr?.message ?? 'unknown error'}`)
      continue
    }

    if (carNum) {
      await supabase.from('cars').insert({
        driver_id: driver.id,
        car_number: carNum,
        color: carColor,
        is_primary: true,
        is_active: true,
      } as object)
    }

    // Link to this track
    await supabase.from('driver_track_history').insert({
      driver_id: driver.id,
      tenant_id: tenantId,
      starts: 0,
      wins: 0,
    } as object)

    created++
  }

  // Mark job committed
  if (jobId) {
    await supabase.from('import_jobs').update({
      status: 'committed',
      summary: { created, matched, errors: errors.slice(0, 20) } as object,
    } as object).eq('id', jobId)
  }

  return { created, matched, errors }
}

// ─── Events+Results import ────────────────────────────────────────────────────

export async function previewResultsImport(
  rows: RawRow[],
  columnMap: ColumnMap,
  eventName: string,
  eventDate: string,
  className: string,
  filename?: string,
): Promise<{ preview?: ImportPreview; error?: string }> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()
  const authClient = await createClient()
  const { data: { user } } = await authClient.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  if (!eventName.trim()) return { error: 'Event name is required' }
  if (!eventDate.trim()) return { error: 'Event date is required' }

  // Check for duplicate event
  const { data: existingEvent } = await supabase
    .from('events')
    .select('id')
    .eq('tenant_id', tenantId)
    .ilike('name', eventName.trim())
    .eq('event_date', eventDate)
    .maybeSingle()

  const lines: PreviewLine[] = []
  let willCreate = 0; let willMatch = 0; let willError = 0

  if (existingEvent) {
    lines.push({ row: 0, text: `Event "${eventName}" on ${eventDate} already exists — results will be added`, status: 'match' })
    willMatch++
  } else {
    lines.push({ row: 0, text: `Will create event "${eventName}" on ${eventDate}`, status: 'create' })
    willCreate++
  }

  const { data: existingDrivers } = await supabase
    .from('drivers')
    .select('id, first_name, last_name')

  type ExistingDriver = { id: string; first_name: string; last_name: string }
  const existingDriverMap = new Map<string, string>()
  for (const d of (existingDrivers ?? []) as ExistingDriver[]) {
    existingDriverMap.set(`${normalize(d.first_name)} ${normalize(d.last_name)}`, d.id)
  }

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    const firstName = applyMap(row, columnMap, 'driver_first_name')
    const lastName = applyMap(row, columnMap, 'driver_last_name')
    const pos = applyMap(row, columnMap, 'finishing_position')

    if (!firstName && !lastName) {
      willError++
      lines.push({ row: i + 2, text: `Row ${i + 2}: missing driver name`, status: 'error' })
      continue
    }
    if (!pos || isNaN(parseInt(pos))) {
      willError++
      lines.push({ row: i + 2, text: `Row ${i + 2}: ${firstName} ${lastName} — missing position`, status: 'error' })
      continue
    }

    const key = `${normalize(firstName)} ${normalize(lastName)}`
    if (existingDriverMap.has(key)) {
      willMatch++
      lines.push({ row: i + 2, text: `P${pos}: ${firstName} ${lastName} — matches existing driver`, status: 'match' })
    } else {
      willCreate++
      lines.push({ row: i + 2, text: `P${pos}: ${firstName} ${lastName} — will be created`, status: 'create' })
    }
  }

  const summary = { willCreate, willMatch, willError, total: rows.length, eventName, eventDate }
  const { data: job } = await supabase.from('import_jobs').insert({
    tenant_id: tenantId,
    uploaded_by: user.id,
    kind: 'events_results',
    filename: filename ?? null,
    status: 'previewed',
    column_map: columnMap as object,
    summary: summary as object,
  } as object).select('id').single()

  return {
    preview: {
      jobId: (job?.id as string) ?? '',
      kind: 'events_results',
      willCreate,
      willMatch,
      willError,
      lines: lines.slice(0, 100),
      eventName,
      eventDate,
      classNames: className ? [className] : [],
    }
  }
}

export async function commitResultsImport(
  rows: RawRow[],
  columnMap: ColumnMap,
  eventName: string,
  eventDate: string,
  className: string,
  jobId: string,
): Promise<CommitResult> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()

  let created = 0; let matched = 0
  const errors: string[] = []

  // ── 1. Upsert event ──────────────────────────────────────────────────────
  let eventId: string
  const { data: existing } = await supabase
    .from('events')
    .select('id')
    .eq('tenant_id', tenantId)
    .ilike('name', eventName.trim())
    .eq('event_date', eventDate)
    .maybeSingle()

  if (existing) {
    eventId = existing.id as string
    matched++
  } else {
    const { data: newEvent, error: evErr } = await supabase
      .from('events')
      .insert({
        tenant_id: tenantId,
        name: eventName.trim(),
        slug: slugify(eventName.trim()),
        event_date: eventDate,
        status: 'completed',
        event_type: 'points_race',
        is_public: true,
      } as object)
      .select('id')
      .single()
    if (evErr || !newEvent) { errors.push(`Event create failed: ${evErr?.message}`); return { created, matched, errors } }
    eventId = newEvent.id as string
    created++
  }

  // ── 2. Find or create class ────────────────────────────────────────────
  const effectiveClass = className.trim() || 'Feature'
  let classId: string

  const { data: existingClass } = await supabase
    .from('classes')
    .select('id')
    .eq('tenant_id', tenantId)
    .ilike('name', effectiveClass)
    .maybeSingle()

  if (existingClass) {
    classId = existingClass.id as string
  } else {
    const { data: newClass, error: clsErr } = await supabase
      .from('classes')
      .insert({
        tenant_id: tenantId,
        name: effectiveClass,
        status: 'active',
        sort_order: 0,
      } as object)
      .select('id')
      .single()
    if (clsErr || !newClass) { errors.push(`Class create failed: ${clsErr?.message}`); return { created, matched, errors } }
    classId = newClass.id as string
  }

  // ── 3. Upsert event_class ─────────────────────────────────────────────
  let eventClassId: string
  const { data: existingEc } = await supabase
    .from('event_classes')
    .select('id')
    .eq('event_id', eventId)
    .eq('class_id', classId)
    .maybeSingle()

  if (existingEc) {
    eventClassId = existingEc.id as string
  } else {
    const { data: newEc, error: ecErr } = await supabase
      .from('event_classes')
      .insert({
        event_id: eventId,
        class_id: classId,
        tenant_id: tenantId,
        status: 'complete',
        billing_type: 'per_entry',
      } as object)
      .select('id')
      .single()
    if (ecErr || !newEc) { errors.push(`EventClass failed: ${ecErr?.message}`); return { created, matched, errors } }
    eventClassId = newEc.id as string
  }

  // ── 4. Upsert feature race ────────────────────────────────────────────
  let raceId: string
  const { data: existingRace } = await supabase
    .from('races')
    .select('id')
    .eq('event_id', eventId)
    .eq('event_class_id', eventClassId)
    .eq('race_type', 'feature')
    .maybeSingle()

  if (existingRace) {
    raceId = existingRace.id as string
    // Clear old results so we can re-import clean
    await supabase.from('results').delete().eq('race_id', raceId)
  } else {
    const { data: newRace, error: raceErr } = await supabase
      .from('races')
      .insert({
        event_id: eventId,
        event_class_id: eventClassId,
        tenant_id: tenantId,
        race_type: 'feature',
        race_status: 'completed',
        race_number: 1,
        scheduled_laps: 20,
        laps_completed: 20,
        completed_at: `${eventDate}T23:59:00Z`,
      } as object)
      .select('id')
      .single()
    if (raceErr || !newRace) { errors.push(`Race create failed: ${raceErr?.message}`); return { created, matched, errors } }
    raceId = newRace.id as string
  }

  // ── 5. Find or create drivers + insert results ────────────────────────
  const { data: allDrivers } = await supabase
    .from('drivers')
    .select('id, first_name, last_name')

  type ExistingDriver = { id: string; first_name: string; last_name: string }
  const driverMap = new Map<string, string>()
  for (const d of (allDrivers ?? []) as ExistingDriver[]) {
    driverMap.set(`${normalize(d.first_name)} ${normalize(d.last_name)}`, d.id)
  }

  const podiumDriverIds: { pos: number; driverId: string }[] = []

  for (const row of rows) {
    const firstName = applyMap(row, columnMap, 'driver_first_name')
    const lastName = applyMap(row, columnMap, 'driver_last_name')
    const carNum = applyMap(row, columnMap, 'car_number') || null
    const posStr = applyMap(row, columnMap, 'finishing_position')
    const lapsStr = applyMap(row, columnMap, 'laps_completed')
    const ptsStr = applyMap(row, columnMap, 'points_earned')

    if (!firstName && !lastName) continue
    const pos = parseInt(posStr)
    if (isNaN(pos)) continue

    const key = `${normalize(firstName)} ${normalize(lastName)}`
    let driverId: string

    if (driverMap.has(key)) {
      driverId = driverMap.get(key)!
    } else {
      const { data: newDriver, error: dErr } = await supabase
        .from('drivers')
        .insert({
          first_name: firstName,
          last_name: lastName,
          is_active: true,
          is_claimed: false,
        } as object)
        .select('id')
        .single()
      if (dErr || !newDriver) { errors.push(`${firstName} ${lastName}: ${dErr?.message}`); continue }
      driverId = newDriver.id as string
      driverMap.set(key, driverId)
      created++

      if (carNum) {
        await supabase.from('cars').insert({
          driver_id: driverId,
          car_number: carNum,
          is_primary: true,
          is_active: true,
        } as object)
      }
    }

    // Link driver to track history
    const { data: histExists } = await supabase
      .from('driver_track_history')
      .select('id')
      .eq('driver_id', driverId)
      .eq('tenant_id', tenantId)
      .maybeSingle()
    if (!histExists) {
      await supabase.from('driver_track_history').insert({
        driver_id: driverId,
        tenant_id: tenantId,
        starts: 0,
        wins: 0,
      } as object)
    }

    const laps = lapsStr ? (parseInt(lapsStr) || 0) : 0
    const pts = ptsStr ? (parseInt(ptsStr) || null) : null

    await supabase.from('results').insert({
      race_id: raceId,
      driver_id: driverId,
      tenant_id: tenantId,
      finishing_position: pos,
      laps_completed: laps,
      points_earned: pts,
      status: 'confirmed',
      is_official: true,
    } as object)

    if (pos <= 3) podiumDriverIds.push({ pos, driverId })
  }

  // ── 6. Update career stats for drivers in this event ─────────────────
  for (const { driverId, pos } of podiumDriverIds) {
    const { data: cur } = await supabase
      .from('drivers')
      .select('career_starts, career_wins')
      .eq('id', driverId)
      .single()
    if (cur) {
      await supabase.from('drivers').update({
        career_starts: ((cur.career_starts as number) ?? 0) + 1,
        career_wins: ((cur.career_wins as number) ?? 0) + (pos === 1 ? 1 : 0),
      } as object).eq('id', driverId)
    }
  }

  // ── 7. Log activity with correct historical date ──────────────────────
  const { data: tenantRow } = await supabase
    .from('tenants')
    .select('name, slug, primary_color')
    .eq('id', tenantId)
    .single()

  if (tenantRow) {
    // Fetch podium details
    const winnerEntry = podiumDriverIds.find(p => p.pos === 1)
    const podiumData: { position: number; driver_name: string; car_number: string; car_color: string }[] = []

    for (const { pos, driverId } of podiumDriverIds.sort((a, b) => a.pos - b.pos).slice(0, 3)) {
      const { data: d } = await supabase
        .from('drivers')
        .select('first_name, last_name, cars(car_number, color, is_primary)')
        .eq('id', driverId)
        .single()
      if (d) {
        const dRow = d as Record<string, unknown>
        const carsArr = Array.isArray(dRow.cars) ? (dRow.cars as { car_number: string; color: string | null; is_primary: boolean }[]) : []
        const car = carsArr.find(c => c.is_primary) ?? carsArr[0]
        podiumData.push({
          position: pos,
          driver_name: `${dRow.first_name} ${dRow.last_name}`,
          car_number: car?.car_number ?? '?',
          car_color: car?.color ?? '#E8651A',
        })
      }
    }

    const fieldSize = rows.length
    const trackName = tenantRow.name as string
    const trackSlug = tenantRow.slug as string

    await logActivity({
      verb: 'event_completed',
      headline: `${trackName} — ${eventName} went official · ${fieldSize} karts`,
      trackId: tenantId,
      eventId,
      payload: {
        event_name: eventName,
        track_name: trackName,
        track_slug: trackSlug,
        field_size: fieldSize,
        podium: podiumData,
      },
      occurredAt: `${eventDate}T23:59:00Z`,
    })

    if (winnerEntry && podiumData[0]) {
      const winner = podiumData[0]
      await logActivity({
        verb: 'driver_won',
        headline: `${winner.driver_name} won the feature at ${trackName}`,
        actorDriverId: winnerEntry.driverId,
        trackId: tenantId,
        eventId,
        payload: {
          driver_name: winner.driver_name,
          driver_id: winnerEntry.driverId,
          car_number: winner.car_number,
          car_color: winner.car_color,
          event_name: eventName,
          track_name: trackName,
          track_slug: trackSlug,
        },
        occurredAt: `${eventDate}T23:59:00Z`,
      })
    }
  }

  if (jobId) {
    await supabase.from('import_jobs').update({
      status: 'committed',
      summary: { created, matched, errors: errors.slice(0, 20) } as object,
    } as object).eq('id', jobId)
  }

  return { created, matched, errors }
}

// ─── Last column map ─────────────────────────────────────────────────────────

export async function getLastColumnMap(kind: 'drivers' | 'events_results'): Promise<ColumnMap | null> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()

  const { data } = await supabase
    .from('import_jobs')
    .select('column_map')
    .eq('tenant_id', tenantId)
    .eq('kind', kind)
    .eq('status', 'committed')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  return (data?.column_map as ColumnMap) ?? null
}
