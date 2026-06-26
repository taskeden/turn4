'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { THE_HANDLE_TENANT_ID } from '@/lib/constants/tenant'
import { sendResultsPosted } from '@/lib/email'
import type { RaceNightMeta, RaceNightStage, WeighInResult } from '@/components/race-night/types'
import type { RaceInsert, ResultInsert, LineupInsert } from '@/types/database'
import { logActivity } from '@/lib/activity'
import { ensureTrackHistory } from '@/lib/track-history'

function getSupabase() {
  return createAdminClient()
}

async function getTenantId(): Promise<string> {
  const store = await cookies()
  return store.get('active_tenant_id')?.value ?? THE_HANDLE_TENANT_ID
}

async function getEvent(eventId: string) {
  const { data } = await getSupabase().from('events').select('settings').eq('id', eventId).single()
  return data as { settings: Record<string, unknown> | null } | null
}

function parseMeta(settings: Record<string, unknown> | null | undefined): RaceNightMeta {
  if (!settings) return defaultMeta()
  const raceNight = settings.raceNight as Partial<RaceNightMeta> | undefined
  if (!raceNight) return defaultMeta()
  return { ...defaultMeta(), ...raceNight }
}

function defaultMeta(): RaceNightMeta {
  return {
    stage: 'checkin',
    pillDraw: {},
    pillDrawLocked: {},
    techStatus: {},
    hotLaps: { condition: '', notes: '' },
    featureFlag: null,
    weighIn: {},
  }
}

async function saveMeta(eventId: string, meta: RaceNightMeta, existingSettings: Record<string, unknown> | null) {
  const settings = { ...(existingSettings ?? {}), raceNight: meta }
  await getSupabase().from('events').update({ settings } as object).eq('id', eventId)
}

function stageToClassStatus(stage: RaceNightStage): string {
  switch (stage) {
    case 'checkin': return 'scheduled'
    case 'hotlaps': return 'hot_laps'
    case 'heat_lineups':
    case 'heat_results': return 'heat_races'
    case 'bmain': return 'b_main'
    case 'feature': return 'feature'
    case 'payouts': return 'complete'
    default: return 'check_in'
  }
}

export async function setStage(eventId: string, stage: RaceNightStage) {
  const activeTenantId = await getTenantId()
  const event = await getEvent(eventId)
  const meta = parseMeta(event?.settings ?? null)
  meta.stage = stage
  await saveMeta(eventId, meta, event?.settings ?? null)
  // Sync event_classes.status so the page can derive stage from DB
  await getSupabase()
    .from('event_classes')
    .update({ status: stageToClassStatus(stage) } as object)
    .eq('event_id', eventId)
    .eq('tenant_id', activeTenantId)
  revalidatePath(`/race-night/${eventId}`)
}

export async function advanceToHotLaps(eventId: string): Promise<{ error?: string }> {
  const supabase = getSupabase()
  const activeTenantId = await getTenantId()

  const { data: allEntries } = await supabase
    .from('entries')
    .select('id, status')
    .eq('event_id', eventId)
    .eq('tenant_id', activeTenantId)

  const checkedInCount = (allEntries ?? []).filter(e => {
    const s = e.status as string
    return s === 'checked_in' || s === 'confirmed'
  }).length
  if (checkedInCount === 0) {
    return { error: 'At least one driver must be checked in before starting Qualifying.' }
  }

  const { error: classError } = await supabase
    .from('event_classes')
    .update({ status: 'hot_laps' } as object)
    .eq('event_id', eventId)
    .eq('tenant_id', activeTenantId)

  if (classError) return { error: classError.message }

  await supabase.from('events').update({ status: 'in_progress' }).eq('id', eventId)

  const event = await getEvent(eventId)
  const meta = parseMeta(event?.settings ?? null)
  meta.stage = 'hotlaps'
  await saveMeta(eventId, meta, event?.settings ?? null)

  revalidatePath(`/race-night/${eventId}`)
  return {}
}

export async function advanceToHeats(
  eventId: string,
  trackCondition: string,
  notes: string,
): Promise<{ error?: string }> {
  const supabase = getSupabase()
  const activeTenantId = await getTenantId()

  await supabase
    .from('events')
    .update({ surface_condition: trackCondition || null, weather_notes: notes || null })
    .eq('id', eventId)

  const { error: classError } = await supabase
    .from('event_classes')
    .update({ status: 'heat_races' } as object)
    .eq('event_id', eventId)
    .eq('tenant_id', activeTenantId)

  if (classError) return { error: classError.message }

  const event = await getEvent(eventId)
  const meta = parseMeta(event?.settings ?? null)
  meta.stage = 'heat_lineups'
  await saveMeta(eventId, meta, event?.settings ?? null)

  revalidatePath(`/race-night/${eventId}`)
  return {}
}

// ── Timed Qualifying ────────────────────────────────────────────────────────
// Drivers run timed laps; admin enters each driver's best lap time. Ranking by
// time sets the heat lineups (fastest qualifiers split across heats, on pole).

export async function saveQualifyingTimes(
  eventId: string,
  times: { entryId: string; time: number | null }[],
): Promise<{ error?: string }> {
  const supabase = getSupabase()
  for (const t of times) {
    const { error } = await supabase
      .from('entries')
      .update({ qualifying_time: t.time } as object)
      .eq('id', t.entryId)
    if (error) return { error: error.message }
  }
  revalidatePath(`/race-night/${eventId}`)
  return {}
}

// Rank checked-in entries by qualifying time (per class), write qualifying_position,
// then advance to heat lineups.
export async function lockQualifyingAndAdvance(eventId: string): Promise<{ error?: string }> {
  const supabase = getSupabase()
  const activeTenantId = await getTenantId()

  const { data: classes } = await supabase
    .from('event_classes')
    .select('id')
    .eq('event_id', eventId)
    .eq('tenant_id', activeTenantId)

  for (const ec of classes ?? []) {
    const { data: entries } = await supabase
      .from('entries')
      .select('id, qualifying_time, status')
      .eq('event_id', eventId)
      .eq('event_class_id', ec.id as string)

    const ranked = (entries ?? [])
      .filter(e => (e.status as string) === 'checked_in' || (e.status as string) === 'confirmed')
      .sort((a, b) => {
        const ta = a.qualifying_time == null ? Infinity : Number(a.qualifying_time)
        const tb = b.qualifying_time == null ? Infinity : Number(b.qualifying_time)
        return ta - tb
      })

    for (let i = 0; i < ranked.length; i++) {
      await supabase
        .from('entries')
        .update({ qualifying_position: i + 1 } as object)
        .eq('id', ranked[i].id as string)
    }
  }

  const { error: classError } = await supabase
    .from('event_classes')
    .update({ status: 'heat_races' } as object)
    .eq('event_id', eventId)
    .eq('tenant_id', activeTenantId)
  if (classError) return { error: classError.message }

  const event = await getEvent(eventId)
  const meta = parseMeta(event?.settings ?? null)
  meta.stage = 'heat_lineups'
  await saveMeta(eventId, meta, event?.settings ?? null)

  revalidatePath(`/race-night/${eventId}`)
  return {}
}

export async function checkInEntry(eventId: string, entryId: string, checked: boolean) {
  await getSupabase()
    .from('entries')
    .update({ status: checked ? 'checked_in' : 'pending' })
    .eq('id', entryId)
  revalidatePath(`/race-night/${eventId}`)
}

export async function lockPillDraw(eventId: string, classId: string, entryIds: string[]) {
  const event = await getEvent(eventId)
  const meta = parseMeta(event?.settings ?? null)

  const nums = Array.from({ length: entryIds.length }, (_, i) => i + 1)
  for (let i = nums.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[nums[i], nums[j]] = [nums[j], nums[i]]
  }
  entryIds.forEach((id, idx) => { meta.pillDraw[id] = nums[idx] })
  meta.pillDrawLocked[classId] = true

  await saveMeta(eventId, meta, event?.settings ?? null)
  revalidatePath(`/race-night/${eventId}`)
}

export async function setTechStatus(eventId: string, entryId: string, status: 'passed' | 'failed' | 'pending') {
  const event = await getEvent(eventId)
  const meta = parseMeta(event?.settings ?? null)
  meta.techStatus[entryId] = status
  await saveMeta(eventId, meta, event?.settings ?? null)
  revalidatePath(`/race-night/${eventId}`)
}

export async function setHotLaps(eventId: string, condition: string, notes: string) {
  const event = await getEvent(eventId)
  const meta = parseMeta(event?.settings ?? null)
  meta.hotLaps = { condition, notes }
  await saveMeta(eventId, meta, event?.settings ?? null)
  revalidatePath(`/race-night/${eventId}`)
}

export async function createHeats(
  eventId: string,
  eventClassId: string,
  entries: { entryId: string; pillNum: number; driverId: string; carNumber: string | null }[],
  numHeats: number,
  scheduledLaps: number,
) {
  const supabase = getSupabase()
  const activeTenantId = await getTenantId()
  const sorted = [...entries].sort((a, b) => a.pillNum - b.pillNum)

  for (let h = 0; h < numHeats; h++) {
    const heatEntries = sorted.filter((_, i) => i % numHeats === h)
    if (heatEntries.length === 0) continue

    const { data: race } = await supabase
      .from('races')
      .insert({
        event_id: eventId,
        event_class_id: eventClassId,
        tenant_id: activeTenantId,
        race_type: 'heat',
        status: 'scheduled',
        race_number: h + 1,
        laps_scheduled: scheduledLaps,
        laps_complete: 0,
        started_at: null,
        completed_at: null,
      } as unknown as RaceInsert)
      .select('id')
      .single()

    if (!race) continue

    const lineups = heatEntries.map((e, pos) => ({
      race_id: race.id,
      tenant_id: activeTenantId,
      entry_id: e.entryId,
      starting_position: pos + 1,
    }))
    await supabase.from('lineups').insert(lineups as unknown as LineupInsert[])
  }

  revalidatePath(`/race-night/${eventId}`)
}

export async function buildBMainAndFeature(
  eventId: string,
  eventClassId: string,
  heatsTransferCount: number,
  bMainLaps: number,
  featureLaps: number,
): Promise<{ error?: string }> {
  const supabase = getSupabase()
  const activeTenantId = await getTenantId()

  const { data: heats } = await supabase
    .from('races')
    .select('id, race_number, results(driver_id, finishing_position, status), lineups(entry_id, entries(driver_id, car_number))')
    .eq('event_id', eventId)
    .eq('event_class_id', eventClassId)
    .eq('race_type', 'heat')
    .eq('status', 'complete')
    .order('race_number')

  if (!heats || heats.length === 0) return { error: 'No completed heats found. Complete all heat races first.' }

  // lineups are entry-based; resolve driver → entry + car via the embedded entry
  const carByDriver = new Map<string, string | null>()
  const entryByDriver = new Map<string, string>()
  for (const heat of heats) {
    for (const l of (heat.lineups ?? []) as unknown as { entry_id: string; entries: { driver_id: string; car_number: string | null } | null }[]) {
      const did = l.entries?.driver_id
      if (!did) continue
      if (!carByDriver.has(did)) carByDriver.set(did, l.entries?.car_number ?? null)
      if (!entryByDriver.has(did)) entryByDriver.set(did, l.entry_id)
    }
  }

  const featureTransfers: { driverId: string; heatNum: number; heatPos: number }[] = []
  const bMainDrivers: { driverId: string; heatPos: number }[] = []

  for (const heat of heats) {
    const results = [...(heat.results ?? [])]
      .filter(r => r.finishing_position != null)
      .sort((a, b) => (a.finishing_position ?? 99) - (b.finishing_position ?? 99))

    results.forEach((r, idx) => {
      if (idx < heatsTransferCount) {
        featureTransfers.push({ driverId: r.driver_id, heatNum: heat.race_number ?? 1, heatPos: idx + 1 })
      } else {
        bMainDrivers.push({ driverId: r.driver_id, heatPos: idx + 1 })
      }
    })
  }

  if (bMainDrivers.length > 0) {
    const { data: existingBMain } = await supabase
      .from('races')
      .select('id')
      .eq('event_id', eventId)
      .eq('event_class_id', eventClassId)
      .eq('race_type', 'b_main')
      .maybeSingle()

    if (!existingBMain) {
      const { data: bMainRace } = await supabase
        .from('races')
        .insert({
          event_id: eventId,
          event_class_id: eventClassId,
          tenant_id: activeTenantId,
          race_type: 'b_main',
          status: 'scheduled',
          race_number: 1,
          laps_scheduled: bMainLaps,
          laps_complete: 0,
          started_at: null,
          completed_at: null,
        } as unknown as RaceInsert)
        .select('id')
        .single()

      if (bMainRace) {
        const bMainLineups = bMainDrivers
          .map((e, idx) => ({
            race_id: bMainRace.id,
            tenant_id: activeTenantId,
            entry_id: entryByDriver.get(e.driverId) ?? null,
            starting_position: idx + 1,
          }))
          .filter(l => l.entry_id)
        await supabase.from('lineups').insert(bMainLineups as unknown as LineupInsert[])
      }
    }
  }

  const byHeat = new Map<number, string[]>()
  for (const t of featureTransfers) {
    if (!byHeat.has(t.heatNum)) byHeat.set(t.heatNum, [])
    byHeat.get(t.heatNum)!.push(t.driverId)
  }
  const heatNums = [...byHeat.keys()].sort((a, b) => a - b)
  const maxPerHeat = Math.max(...Array.from(byHeat.values()).map(v => v.length))
  const featureLineup: string[] = []
  for (let pos = 0; pos < maxPerHeat; pos++) {
    for (const heatNum of heatNums) {
      const drivers = byHeat.get(heatNum) ?? []
      if (pos < drivers.length) featureLineup.push(drivers[pos])
    }
  }

  if (featureLineup.length > 0) {
    const { data: existingFeature } = await supabase
      .from('races')
      .select('id')
      .eq('event_id', eventId)
      .eq('event_class_id', eventClassId)
      .eq('race_type', 'feature')
      .maybeSingle()

    if (!existingFeature) {
      const { data: featureRace } = await supabase
        .from('races')
        .insert({
          event_id: eventId,
          event_class_id: eventClassId,
          tenant_id: activeTenantId,
          race_type: 'feature',
          status: 'scheduled',
          race_number: 1,
          laps_scheduled: featureLaps,
          laps_complete: 0,
          started_at: null,
          completed_at: null,
        } as unknown as RaceInsert)
        .select('id')
        .single()

      if (featureRace) {
        const featureLineupInserts = featureLineup
          .map((driverId, idx) => ({
            race_id: featureRace.id,
            tenant_id: activeTenantId,
            entry_id: entryByDriver.get(driverId) ?? null,
            starting_position: idx + 1,
          }))
          .filter(l => l.entry_id)
        await supabase.from('lineups').insert(featureLineupInserts as unknown as LineupInsert[])
      }
    }
  }

  revalidatePath(`/race-night/${eventId}`)
  return {}
}

export async function addBMainTransfers(
  eventId: string,
  eventClassId: string,
  transferCount: number,
): Promise<{ error?: string }> {
  const supabase = getSupabase()
  const activeTenantId = await getTenantId()

  const { data: bMain } = await supabase
    .from('races')
    .select('id, results(driver_id, finishing_position), lineups(entry_id, entries(driver_id))')
    .eq('event_id', eventId)
    .eq('event_class_id', eventClassId)
    .eq('race_type', 'b_main')
    .eq('status', 'complete')
    .maybeSingle()

  if (!bMain) return { error: 'No completed LCQ found.' }

  // lineups are entry-based — resolve each LCQ driver to their entry id
  const entryByDriver = new Map<string, string>()
  for (const l of (bMain.lineups ?? []) as unknown as { entry_id: string; entries: { driver_id: string } | null }[]) {
    const did = l.entries?.driver_id
    if (did && !entryByDriver.has(did)) entryByDriver.set(did, l.entry_id)
  }

  const bMainTransfers = [...(bMain.results ?? [])]
    .filter(r => r.finishing_position != null)
    .sort((a, b) => (a.finishing_position ?? 99) - (b.finishing_position ?? 99))
    .slice(0, transferCount)

  if (bMainTransfers.length === 0) return { error: 'No LCQ results found.' }

  const { data: feature } = await supabase
    .from('races')
    .select('id, lineups(starting_position, entries(driver_id))')
    .eq('event_id', eventId)
    .eq('event_class_id', eventClassId)
    .eq('race_type', 'feature')
    .maybeSingle()

  if (!feature) return { error: 'No feature race found. Build feature first.' }

  const featureLineups = (feature.lineups ?? []) as unknown as { starting_position: number | null; entries: { driver_id: string } | null }[]
  const maxPos = Math.max(0, ...featureLineups.map(l => l.starting_position ?? 0))
  const existingDriverIds = new Set(featureLineups.map(l => l.entries?.driver_id).filter(Boolean))

  const newTransfers = bMainTransfers.filter(r => !existingDriverIds.has(r.driver_id) && entryByDriver.has(r.driver_id))

  if (newTransfers.length === 0) return {}

  const newLineups = newTransfers.map((r, idx) => ({
    race_id: feature.id,
    tenant_id: activeTenantId,
    entry_id: entryByDriver.get(r.driver_id)!,
    starting_position: maxPos + idx + 1,
  }))

  await supabase.from('lineups').insert(newLineups as unknown as LineupInsert[])
  revalidatePath(`/race-night/${eventId}`)
  return {}
}

export async function addWalkUpEntry(
  eventId: string,
  eventClassId: string,
  firstName: string,
  lastName: string,
  carNumber: string,
): Promise<{ error?: string }> {
  const supabase = getSupabase()
  const activeTenantId = await getTenantId()

  const { data: driver, error: driverError } = await supabase
    .from('drivers')
    .insert({
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      is_active: true,
      is_claimed: false,
      city: null,
      state: null,
      avatar_url: null,
      date_of_birth: null,
    })
    .select('id')
    .single()

  if (driverError || !driver) return { error: `Failed to create driver: ${driverError?.message}` }

  let carId: string | null = null
  if (carNumber.trim()) {
    const { data: car } = await supabase
      .from('cars')
      .insert({
        driver_id: driver.id,
        car_number: carNumber.trim(),
        is_primary: true,
        is_active: true,
      })
      .select('id')
      .single()
    carId = car?.id ?? null
  }

  const { data: eventClass } = await supabase
    .from('event_classes')
    .select('entry_fee')
    .eq('id', eventClassId)
    .single()
  const entryFee = (eventClass?.entry_fee as number | null) ?? null

  const { error: entryError } = await supabase
    .from('entries')
    .insert({
      event_id: eventId,
      event_class_id: eventClassId,
      tenant_id: activeTenantId,
      driver_id: driver.id,
      car_id: carId,
      car_number: carNumber.trim() || null,
      status: 'approved',
      tech_passed: false,
      entry_fee_paid: false,
      entry_fee_amount: entryFee,
      payment_method: 'cash',
    } as object)

  if (entryError) return { error: `Failed to create entry: ${entryError.message}` }

  // Link the walk-up driver to the track so they appear on the dashboard Drivers tab
  await ensureTrackHistory(supabase, driver.id as string, activeTenantId)

  revalidatePath(`/race-night/${eventId}`)
  return {}
}

export async function checkInDriver(entryId: string, eventId: string): Promise<{ error?: string }> {
  const supabase = getSupabase()
  const { error } = await supabase
    .from('entries')
    .update({
      status: 'checked_in',
      checked_in_at: new Date().toISOString(),
      tech_passed: true,
    })
    .eq('id', entryId)
  if (error) return { error: error.message }
  revalidatePath(`/race-night/${eventId}`)
  return {}
}

export async function undoCheckIn(entryId: string, eventId: string): Promise<{ error?: string }> {
  const supabase = getSupabase()
  const { error } = await supabase
    .from('entries')
    .update({
      status: 'approved',
      checked_in_at: null,
      tech_passed: false,
    })
    .eq('id', entryId)
  if (error) return { error: error.message }
  revalidatePath(`/race-night/${eventId}`)
  return {}
}

export async function startRace(eventId: string, raceId: string) {
  await getSupabase()
    .from('races')
    .update({ status: 'in_progress', started_at: new Date().toISOString() })
    .eq('id', raceId)
  revalidatePath(`/race-night/${eventId}`)
}

export async function setRaceFlag(eventId: string, raceId: string, flag: 'green' | 'yellow' | 'red') {
  const statusMap = { green: 'in_progress', yellow: 'caution', red: 'red_flag' } as const
  await getSupabase().from('races').update({ status: statusMap[flag] }).eq('id', raceId)
  revalidatePath(`/race-night/${eventId}`)
}

export async function saveResults(
  eventId: string,
  raceId: string,
  results: { driverId: string; position: number | null; laps: number; status: string; payout?: number | null }[],
) {
  const supabase = getSupabase()
  const activeTenantId = await getTenantId()

  await supabase.from('results').delete().eq('race_id', raceId)

  const inserts = results.map((r) => ({
    race_id: raceId,
    event_id: eventId,
    tenant_id: activeTenantId,
    driver_id: r.driverId,
    finishing_position: r.position,
    laps_complete: r.laps,
    best_lap: null,
    status: r.status ?? 'running',
    points_earned: null,
    payout: r.payout ?? null,
  }))

  await supabase.from('results').insert(inserts as unknown as ResultInsert[])
  await supabase
    .from('races')
    .update({ status: 'complete', completed_at: new Date().toISOString() })
    .eq('id', raceId)

  revalidatePath(`/race-night/${eventId}`)
}

export async function saveWeighIn(eventId: string, raceId: string, results: WeighInResult[]) {
  const event = await getEvent(eventId)
  const meta = parseMeta(event?.settings ?? null)
  if (!meta.weighIn) meta.weighIn = {}
  meta.weighIn[raceId] = results
  await saveMeta(eventId, meta, event?.settings ?? null)
  revalidatePath(`/race-night/${eventId}`)
}

const DEFAULT_POINTS_SCHEDULE: Record<number, number> = {
  1: 175, 2: 170, 3: 165, 4: 160, 5: 155,
  6: 150, 7: 146, 8: 142, 9: 138, 10: 134,
  11: 130, 12: 127, 13: 124, 14: 121, 15: 118,
  16: 115, 17: 112, 18: 109, 19: 106, 20: 103,
}

async function calculatePointsForEvent(eventId: string): Promise<void> {
  const supabase = getSupabase()

  // Phase 1: Write points_earned to each result row
  const { data: featureRaces } = await supabase
    .from('races')
    .select('id, event_class_id, results(id, driver_id, finishing_position, status)')
    .eq('event_id', eventId)
    .eq('race_type', 'feature')
    .eq('status', 'complete')

  if (!featureRaces?.length) return

  const programIds = new Set<string>()

  for (const race of featureRaces) {
    let pointsStructure: Record<number, number> = DEFAULT_POINTS_SCHEDULE
    let programId: string | null = null

    const { data: eventClass } = await supabase
      .from('event_classes')
      .select('class_id')
      .eq('id', race.event_class_id)
      .single()

    if (eventClass?.class_id) {
      const { data: program } = await supabase
        .from('points_programs')
        .select('id, points_structure')
        .eq('class_id', eventClass.class_id)
        .maybeSingle()
      if (program) {
        programId = program.id as string
        programIds.add(programId)
        if (program.points_structure) {
          pointsStructure = program.points_structure as Record<number, number>
        }
      }
    }

    for (const result of (race.results ?? [])) {
      const pos = result.finishing_position
      const pts = pos != null
        ? (pointsStructure[pos] ?? Math.max(0, 103 - (pos - 20) * 3))
        : 0
      await supabase.from('results').update({ points_earned: pts }).eq('id', result.id)
    }
  }

  // Phase 2: Rebuild points_standings for each affected program
  for (const programId of programIds) {
    await rebuildStandingsForProgram(programId)
  }
}

async function rebuildStandingsForProgram(programId: string): Promise<void> {
  const supabase = getSupabase()

  // Get program → series → tenant + year + class
  const { data: program } = await supabase
    .from('points_programs')
    .select('id, class_id, series(id, tenant_id, year)')
    .eq('id', programId)
    .single()

  if (!program) return

  const seriesRaw = program.series as unknown
  const seriesArr = Array.isArray(seriesRaw) ? seriesRaw : seriesRaw ? [seriesRaw] : []
  const series = (seriesArr[0] ?? null) as Record<string, unknown> | null
  if (!series) return

  const tenantId = series.tenant_id as string
  const year = series.year as number
  const classId = program.class_id as string

  // Find all feature race results for this class in this tenant's season
  const yearStart = `${year}-01-01`
  const yearEnd = `${year}-12-31`

  const { data: eventClassRows } = await supabase
    .from('event_classes')
    .select('id, events(id, event_date, status)')
    .eq('class_id', classId)
    .eq('tenant_id', tenantId)

  const validEventClassIds = (eventClassRows ?? [])
    .filter(ec => {
      const evRaw = ec.events as unknown
      const evArr = Array.isArray(evRaw) ? evRaw : evRaw ? [evRaw] : []
      const ev = (evArr[0] ?? null) as Record<string, unknown> | null
      if (!ev) return false
      const date = ev.event_date as string | null
      const status = ev.status as string
      if (status !== 'completed') return false
      if (!date) return false
      return date >= yearStart && date <= yearEnd
    })
    .map(ec => ec.id as string)

  if (validEventClassIds.length === 0) return

  const { data: featureRaces } = await supabase
    .from('races')
    .select('id')
    .in('event_class_id', validEventClassIds)
    .eq('race_type', 'feature')
    .eq('status', 'complete')

  if (!featureRaces?.length) return

  const raceIds = featureRaces.map(r => (r as Record<string, unknown>).id as string)

  const { data: allResults } = await supabase
    .from('results')
    .select('driver_id, finishing_position, points_earned, status, is_official')
    .in('race_id', raceIds)
    .eq('is_official', true)

  if (!allResults?.length) return

  // Aggregate per driver
  const driverMap = new Map<string, {
    points_total: number
    wins: number
    top5s: number
    top10s: number
    starts: number
  }>()

  for (const result of allResults) {
    const driverId = result.driver_id as string
    if (!driverId) continue

    const pos = result.finishing_position as number | null
    const pts = (result.points_earned as number) ?? 0
    const existing = driverMap.get(driverId) ?? { points_total: 0, wins: 0, top5s: 0, top10s: 0, starts: 0 }

    driverMap.set(driverId, {
      points_total: existing.points_total + pts,
      wins: existing.wins + (pos === 1 ? 1 : 0),
      top5s: existing.top5s + (pos != null && pos <= 5 ? 1 : 0),
      top10s: existing.top10s + (pos != null && pos <= 10 ? 1 : 0),
      starts: existing.starts + 1,
    })
  }

  // Sort by points descending, assign position
  const sorted = [...driverMap.entries()].sort((a, b) => b[1].points_total - a[1].points_total)
  const leaderPoints = sorted[0]?.[1].points_total ?? 0

  for (let i = 0; i < sorted.length; i++) {
    const [driverId, stats] = sorted[i]
    await supabase.from('points_standings').upsert({
      points_program_id: programId,
      driver_id: driverId,
      tenant_id: tenantId,
      position: i + 1,
      points_total: stats.points_total,
      wins: stats.wins,
      top5s: stats.top5s,
      top10s: stats.top10s,
      starts: stats.starts,
      points_behind_leader: leaderPoints - stats.points_total,
    } as object, { onConflict: 'points_program_id,driver_id' })
  }

  // Update driver career stats
  for (const [driverId, stats] of driverMap.entries()) {
    const { data: current } = await supabase
      .from('drivers')
      .select('career_starts, career_wins, career_top5s, career_top10s')
      .eq('id', driverId)
      .single()
    if (!current) continue
    await supabase.from('drivers').update({
      career_starts: Math.max((current.career_starts as number) ?? 0, stats.starts),
      career_wins: Math.max((current.career_wins as number) ?? 0, stats.wins),
      career_top5s: Math.max((current.career_top5s as number) ?? 0, stats.top5s),
      career_top10s: Math.max((current.career_top10s as number) ?? 0, stats.top10s),
    } as object).eq('id', driverId)
  }
}

async function sendResultsEmails(eventId: string, featureRaces: unknown[]) {
  const supabase = getSupabase()

  // Fetch event + tenant info
  const { data: eventRow } = await supabase
    .from('events')
    .select('name, event_date, tenant_id, tenants(name, slug)')
    .eq('id', eventId)
    .single()
  if (!eventRow) return

  const tenantRaw = eventRow.tenants as unknown
  const tenantArr = Array.isArray(tenantRaw) ? tenantRaw : tenantRaw ? [tenantRaw] : []
  const tenant = (tenantArr[0] ?? null) as { name: string; slug: string } | null
  if (!tenant) return

  const eventName = eventRow.name as string
  const eventDate = eventRow.event_date as string | null

  // Collect feature winners
  const winners: { className: string; driverName: string; carNumber: string }[] = []
  const winnerDriverIds: string[] = []

  for (const race of featureRaces) {
    const r = race as Record<string, unknown>
    const results = (r.results as Record<string, unknown>[] | null) ?? []
    const ecRaw = r.event_classes as unknown
    const ecArr = Array.isArray(ecRaw) ? ecRaw : ecRaw ? [ecRaw] : []
    const ec = (ecArr[0] ?? null) as Record<string, unknown> | null
    const clsRaw = ec?.classes as unknown
    const clsArr = Array.isArray(clsRaw) ? clsRaw : clsRaw ? [clsRaw] : []
    const cls = (clsArr[0] ?? null) as { name: string } | null
    const className = cls?.name ?? 'Feature'

    const winner = results
      .filter(res => (res.finishing_position as number) === 1)
      .map(res => ({ driverId: res.driver_id as string, pos: res.finishing_position as number }))[0]

    if (winner) winnerDriverIds.push(winner.driverId)
  }

  // Fetch winner driver names + car numbers
  const driverMap = new Map<string, { name: string; carNumber: string }>()
  if (winnerDriverIds.length > 0) {
    const { data: winnerDrivers } = await supabase
      .from('drivers')
      .select('id, first_name, last_name, cars(car_number, is_primary)')
      .in('id', winnerDriverIds)
    for (const d of winnerDrivers ?? []) {
      const dRow = d as Record<string, unknown>
      const carsArr = Array.isArray(dRow.cars) ? (dRow.cars as Record<string, unknown>[]) : []
      const primaryCar = carsArr.find(c => c.is_primary) ?? carsArr[0]
      driverMap.set(dRow.id as string, {
        name: `${dRow.first_name} ${dRow.last_name}`,
        carNumber: (primaryCar?.car_number as string) ?? '?',
      })
    }
  }

  // Rebuild winners list with names
  for (const race of featureRaces) {
    const r = race as Record<string, unknown>
    const results = (r.results as Record<string, unknown>[] | null) ?? []
    const ecRaw = r.event_classes as unknown
    const ecArr = Array.isArray(ecRaw) ? ecRaw : ecRaw ? [ecRaw] : []
    const ec = (ecArr[0] ?? null) as Record<string, unknown> | null
    const clsRaw = ec?.classes as unknown
    const clsArr = Array.isArray(clsRaw) ? clsRaw : clsRaw ? [clsRaw] : []
    const cls = (clsArr[0] ?? null) as { name: string } | null
    const className = cls?.name ?? 'Feature'

    const winnerResult = results.find(res => (res.finishing_position as number) === 1)
    if (winnerResult) {
      const dId = winnerResult.driver_id as string
      const info = driverMap.get(dId)
      if (info) winners.push({ className, driverName: info.name, carNumber: info.carNumber })
    }
  }

  // Collect emails + driver positions from entries
  const { data: entries } = await supabase
    .from('entries')
    .select('id, driver_id, event_class_id, notes, drivers(first_name, last_name)')
    .eq('event_id', eventId)

  // Build driver → finishing position map from feature results
  const positionByDriver = new Map<string, { pos: number; className: string }>()
  for (const race of featureRaces) {
    const r = race as Record<string, unknown>
    const results = (r.results as Record<string, unknown>[] | null) ?? []
    const ecRaw = r.event_classes as unknown
    const ecArr = Array.isArray(ecRaw) ? ecRaw : ecRaw ? [ecRaw] : []
    const ec = (ecArr[0] ?? null) as Record<string, unknown> | null
    const clsRaw = ec?.classes as unknown
    const clsArr = Array.isArray(clsRaw) ? clsRaw : clsRaw ? [clsRaw] : []
    const cls = (clsArr[0] ?? null) as { name: string } | null
    for (const res of results) {
      const pos = res.finishing_position as number | null
      if (pos != null) {
        positionByDriver.set(res.driver_id as string, { pos, className: cls?.name ?? '' })
      }
    }
  }

  // Send to each driver who has an email in their entry notes
  for (const entry of entries ?? []) {
    const e = entry as Record<string, unknown>
    let email: string | null = null
    try {
      const notes = JSON.parse((e.notes as string) ?? '{}') as Record<string, unknown>
      if (typeof notes.email === 'string' && notes.email.includes('@')) {
        email = notes.email
      }
    } catch { /* skip */ }
    if (!email) continue

    const driverRaw = e.drivers as unknown
    const driverArr = Array.isArray(driverRaw) ? driverRaw : driverRaw ? [driverRaw] : []
    const driver = (driverArr[0] ?? null) as { first_name: string; last_name: string } | null
    const driverName = driver ? `${driver.first_name} ${driver.last_name}` : 'Driver'

    const myResult = positionByDriver.get(e.driver_id as string)

    await sendResultsPosted({
      to: email,
      driverName,
      driverPosition: myResult?.pos ?? null,
      driverClass: myResult?.className ?? null,
      winners,
      eventName,
      eventDate,
      trackName: tenant.name,
      trackSlug: tenant.slug,
      eventId,
    })
  }
}

export async function markEventComplete(eventId: string) {
  const supabase = getSupabase()

  // Mark all completed feature race results as official before calculating points
  const { data: featureRaces } = await supabase
    .from('races')
    .select('id, event_class_id, results(id, driver_id, finishing_position), event_classes(classes(name))')
    .eq('event_id', eventId)
    .eq('race_type', 'feature')
    .eq('status', 'complete')

  if (featureRaces?.length) {
    const raceIds = featureRaces.map(r => (r as Record<string, unknown>).id as string)
    await supabase.from('results').update({ is_official: true } as object).in('race_id', raceIds)
  }

  await supabase.from('events').update({ status: 'completed' }).eq('id', eventId)
  await calculatePointsForEvent(eventId)

  // Write activity rows — non-blocking
  void writeCompletionActivity(eventId, featureRaces ?? [])

  // Fire results emails in the background — non-blocking
  void sendResultsEmails(eventId, featureRaces ?? [])

  revalidatePath(`/race-night/${eventId}`)
  revalidatePath('/points')
  revalidatePath('/dashboard')
}

async function writeCompletionActivity(eventId: string, featureRaces: unknown[]) {
  const supabase = getSupabase()

  const { data: eventRow } = await supabase
    .from('events')
    .select('name, event_date, tenant_id, tenants(name, slug, primary_color)')
    .eq('id', eventId)
    .single()
  if (!eventRow) return

  const tenantRaw = eventRow.tenants as unknown
  const tenantArr = Array.isArray(tenantRaw) ? tenantRaw : tenantRaw ? [tenantRaw] : []
  const tenant = (tenantArr[0] ?? null) as { name: string; slug: string; primary_color: string | null } | null
  if (!tenant) return

  const tenantId = eventRow.tenant_id as string
  const eventName = eventRow.name as string

  // Count total entries across all feature races
  let fieldSize = 0
  const podiumDriverIds: string[] = []
  type ResultRow = { driver_id: string; finishing_position: number | null }

  for (const race of featureRaces) {
    const r = race as Record<string, unknown>
    const results = (r.results as ResultRow[] | null) ?? []
    const sorted = [...results]
      .filter(res => res.finishing_position != null)
      .sort((a, b) => (a.finishing_position ?? 99) - (b.finishing_position ?? 99))
    fieldSize = Math.max(fieldSize, sorted.length)
    for (const res of sorted.slice(0, 3)) {
      if (!podiumDriverIds.includes(res.driver_id)) podiumDriverIds.push(res.driver_id)
    }
  }

  // Fetch podium drivers + cars
  const podiumData: { position: number; driver_name: string; car_number: string; car_color: string; driver_id: string }[] = []
  if (podiumDriverIds.length > 0) {
    const { data: driverRows } = await supabase
      .from('drivers')
      .select('id, first_name, last_name, cars(car_number, color, is_primary)')
      .in('id', podiumDriverIds)

    const driverMap = new Map<string, { name: string; carNumber: string; carColor: string }>()
    for (const d of driverRows ?? []) {
      const dRow = d as Record<string, unknown>
      const carsArr = Array.isArray(dRow.cars) ? (dRow.cars as { car_number: string; color: string | null; is_primary: boolean }[]) : []
      const car = carsArr.find(c => c.is_primary) ?? carsArr[0]
      driverMap.set(dRow.id as string, {
        name: `${dRow.first_name} ${dRow.last_name}`,
        carNumber: car?.car_number ?? '?',
        carColor: car?.color ?? '#ff5a1f',
      })
    }

    // Get positions from the first feature race
    const firstFeature = featureRaces[0] as Record<string, unknown> | undefined
    const firstResults = (firstFeature?.results as ResultRow[] | null) ?? []
    const sorted = [...firstResults]
      .filter(r => r.finishing_position != null)
      .sort((a, b) => (a.finishing_position ?? 99) - (b.finishing_position ?? 99))
      .slice(0, 3)

    for (const res of sorted) {
      const info = driverMap.get(res.driver_id)
      if (info) {
        podiumData.push({
          position: res.finishing_position ?? 0,
          driver_name: info.name,
          car_number: info.carNumber,
          car_color: info.carColor,
          driver_id: res.driver_id,
        })
      }
    }
  }

  const winner = podiumData[0]
  const occurredAt = eventRow.event_date as string | null

  // Insert event_completed row
  await logActivity({
    verb: 'event_completed',
    headline: `${tenant.name} — ${eventName} went official · ${fieldSize} karts`,
    trackId: tenantId,
    eventId,
    payload: {
      event_name: eventName,
      track_name: tenant.name,
      track_slug: tenant.slug,
      field_size: fieldSize,
      podium: podiumData.map(({ driver_id: _id, ...rest }) => rest),
    },
    occurredAt: occurredAt ?? undefined,
  })

  // Insert driver_won row for the feature winner
  if (winner) {
    await logActivity({
      verb: 'driver_won',
      headline: `${winner.driver_name} won the feature at ${tenant.name}`,
      actorDriverId: winner.driver_id,
      trackId: tenantId,
      eventId,
      payload: {
        driver_name: winner.driver_name,
        driver_id: winner.driver_id,
        car_number: winner.car_number,
        car_color: winner.car_color,
        event_name: eventName,
        track_name: tenant.name,
        track_slug: tenant.slug,
      },
      occurredAt: occurredAt ?? undefined,
    })
  }
}

export async function togglePayoutPaid(resultId: string, paid: boolean, eventId: string): Promise<{ error?: string }> {
  const { error } = await getSupabase()
    .from('results')
    .update({ payout_paid: paid } as object)
    .eq('id', resultId)
  if (error) return { error: error.message }
  revalidatePath(`/race-night/${eventId}`)
  return {}
}

export async function updateEventStatus(eventId: string, status: string) {
  await getSupabase().from('events').update({ status }).eq('id', eventId)
  revalidatePath(`/events/${eventId}`)
  revalidatePath('/events')
}
