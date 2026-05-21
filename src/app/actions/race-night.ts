'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { RaceNightMeta, RaceNightStage, WeighInResult } from '@/components/race-night/types'
import type { RaceInsert, ResultInsert, LineupInsert } from '@/types/database'

function getSupabase() {
  return createAdminClient()
}

async function getEvent(eventId: string) {
  const { data } = await getSupabase().from('events').select('notes').eq('id', eventId).single()
  return data
}

function parseMeta(notes: string | null): RaceNightMeta {
  if (!notes) return defaultMeta()
  try {
    const parsed = JSON.parse(notes)
    return parsed.raceNight ?? defaultMeta()
  } catch {
    return defaultMeta()
  }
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

async function saveMeta(eventId: string, meta: RaceNightMeta, existingNotes: string | null) {
  let base: Record<string, unknown> = {}
  if (existingNotes) {
    try { base = JSON.parse(existingNotes) } catch { /* ignore */ }
  }
  const notes = JSON.stringify({ ...base, raceNight: meta })
  await getSupabase().from('events').update({ notes }).eq('id', eventId)
}

export async function setStage(eventId: string, stage: RaceNightStage) {
  const event = await getEvent(eventId)
  const meta = parseMeta(event?.notes ?? null)
  meta.stage = stage
  await saveMeta(eventId, meta, event?.notes ?? null)
  revalidatePath(`/race-night/${eventId}`)
}

export async function checkInEntry(eventId: string, entryId: string, checked: boolean) {
  await getSupabase()
    .from('entries')
    .update({ status: checked ? 'confirmed' : 'pending' })
    .eq('id', entryId)
  revalidatePath(`/race-night/${eventId}`)
}

export async function lockPillDraw(eventId: string, classId: string, entryIds: string[]) {
  const event = await getEvent(eventId)
  const meta = parseMeta(event?.notes ?? null)

  const nums = Array.from({ length: entryIds.length }, (_, i) => i + 1)
  for (let i = nums.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[nums[i], nums[j]] = [nums[j], nums[i]]
  }
  entryIds.forEach((id, idx) => { meta.pillDraw[id] = nums[idx] })
  meta.pillDrawLocked[classId] = true

  await saveMeta(eventId, meta, event?.notes ?? null)
  revalidatePath(`/race-night/${eventId}`)
}

export async function setTechStatus(eventId: string, entryId: string, status: 'passed' | 'failed' | 'pending') {
  const event = await getEvent(eventId)
  const meta = parseMeta(event?.notes ?? null)
  meta.techStatus[entryId] = status
  await saveMeta(eventId, meta, event?.notes ?? null)
  revalidatePath(`/race-night/${eventId}`)
}

export async function setHotLaps(eventId: string, condition: string, notes: string) {
  const event = await getEvent(eventId)
  const meta = parseMeta(event?.notes ?? null)
  meta.hotLaps = { condition, notes }
  await saveMeta(eventId, meta, event?.notes ?? null)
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
  const sorted = [...entries].sort((a, b) => a.pillNum - b.pillNum)

  for (let h = 0; h < numHeats; h++) {
    const heatEntries = sorted.filter((_, i) => i % numHeats === h)
    if (heatEntries.length === 0) continue

    const raceInsert: RaceInsert = {
      event_id: eventId,
      event_class_id: eventClassId,
      race_type: 'heat',
      race_status: 'scheduled',
      race_number: h + 1,
      scheduled_laps: scheduledLaps,
      laps_completed: 0,
      started_at: null,
      completed_at: null,
      notes: null,
    }
    const { data: race } = await supabase.from('races').insert(raceInsert).select('id').single()
    if (!race) continue

    const lineups: LineupInsert[] = heatEntries.map((e, pos) => ({
      race_id: race.id,
      driver_id: e.driverId,
      starting_position: pos + 1,
      car_number: e.carNumber,
    }))
    await supabase.from('lineups').insert(lineups)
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

  // Get completed heats with results + lineups
  const { data: heats } = await supabase
    .from('races')
    .select('id, race_number, results(driver_id, finishing_position, status), lineups(driver_id, car_number)')
    .eq('event_id', eventId)
    .eq('event_class_id', eventClassId)
    .eq('race_type', 'heat')
    .eq('race_status', 'completed')
    .order('race_number')

  if (!heats || heats.length === 0) return { error: 'No completed heats found. Complete all heat races first.' }

  // Build car number map from lineups
  const carByDriver = new Map<string, string | null>()
  for (const heat of heats) {
    for (const l of (heat.lineups ?? [])) {
      if (!carByDriver.has(l.driver_id)) carByDriver.set(l.driver_id, l.car_number)
    }
  }

  // Split each heat's results into transfers and non-transfers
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

  // Create B-Main if there are non-transfers
  if (bMainDrivers.length > 0) {
    const { data: existingBMain } = await supabase
      .from('races')
      .select('id')
      .eq('event_id', eventId)
      .eq('event_class_id', eventClassId)
      .eq('race_type', 'qualifier')
      .maybeSingle()

    if (!existingBMain) {
      const { data: bMainRace } = await supabase
        .from('races')
        .insert({
          event_id: eventId,
          event_class_id: eventClassId,
          race_type: 'qualifier',
          race_status: 'scheduled',
          race_number: 1,
          scheduled_laps: bMainLaps,
          laps_completed: 0,
          started_at: null,
          completed_at: null,
          notes: null,
        } as RaceInsert)
        .select('id')
        .single()

      if (bMainRace) {
        const bMainLineups: LineupInsert[] = bMainDrivers.map((e, idx) => ({
          race_id: bMainRace.id,
          driver_id: e.driverId,
          starting_position: idx + 1,
          car_number: carByDriver.get(e.driverId) ?? null,
        }))
        await supabase.from('lineups').insert(bMainLineups)
      }
    }
  }

  // Build interleaved feature lineup: 1st from H1, 1st from H2, 2nd from H1, 2nd from H2, etc.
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
          race_type: 'feature',
          race_status: 'scheduled',
          race_number: 1,
          scheduled_laps: featureLaps,
          laps_completed: 0,
          started_at: null,
          completed_at: null,
          notes: null,
        } as RaceInsert)
        .select('id')
        .single()

      if (featureRace) {
        const featureLineupInserts: LineupInsert[] = featureLineup.map((driverId, idx) => ({
          race_id: featureRace.id,
          driver_id: driverId,
          starting_position: idx + 1,
          car_number: carByDriver.get(driverId) ?? null,
        }))
        await supabase.from('lineups').insert(featureLineupInserts)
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

  // Get completed B-Main for this class
  const { data: bMain } = await supabase
    .from('races')
    .select('id, results(driver_id, finishing_position), lineups(driver_id, car_number)')
    .eq('event_id', eventId)
    .eq('event_class_id', eventClassId)
    .eq('race_type', 'qualifier')
    .eq('race_status', 'completed')
    .maybeSingle()

  if (!bMain) return { error: 'No completed B-Main found.' }

  // Get top N finishers
  const bMainTransfers = [...(bMain.results ?? [])]
    .filter(r => r.finishing_position != null)
    .sort((a, b) => (a.finishing_position ?? 99) - (b.finishing_position ?? 99))
    .slice(0, transferCount)

  if (bMainTransfers.length === 0) return { error: 'No B-Main results found.' }

  // Find the feature race
  const { data: feature } = await supabase
    .from('races')
    .select('id, lineups(driver_id, starting_position)')
    .eq('event_id', eventId)
    .eq('event_class_id', eventClassId)
    .eq('race_type', 'feature')
    .maybeSingle()

  if (!feature) return { error: 'No feature race found. Build feature first.' }

  // Find next starting position
  const maxPos = Math.max(0, ...(feature.lineups ?? []).map(l => l.starting_position ?? 0))
  const carByDriver = new Map(bMain.lineups?.map(l => [l.driver_id, l.car_number]) ?? [])

  // Check if already added
  const existingDriverIds = new Set(feature.lineups?.map(l => l.driver_id) ?? [])
  const newTransfers = bMainTransfers.filter(r => !existingDriverIds.has(r.driver_id))

  if (newTransfers.length === 0) return {}

  const newLineups: LineupInsert[] = newTransfers.map((r, idx) => ({
    race_id: feature.id,
    driver_id: r.driver_id,
    starting_position: maxPos + idx + 1,
    car_number: carByDriver.get(r.driver_id) ?? null,
  }))

  await supabase.from('lineups').insert(newLineups)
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

  // Create driver record
  const { data: driver, error: driverError } = await supabase
    .from('drivers')
    .insert({
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      is_active: true,
      profile_id: null,
      hometown: null,
      state: null,
      birthdate: null,
      license_number: null,
      photo_url: null,
      bio: null,
    })
    .select('id')
    .single()

  if (driverError || !driver) return { error: `Failed to create driver: ${driverError?.message}` }

  // Create entry record
  const { error: entryError } = await supabase
    .from('entries')
    .insert({
      event_id: eventId,
      event_class_id: eventClassId,
      driver_id: driver.id,
      car_number: carNumber.trim() || null,
      status: 'pending',
      car_id: null,
      transponder_number: null,
      entry_fee_paid: null,
      stripe_pi_id: null,
      waiver_signed: false,
      notes: null,
    })

  if (entryError) return { error: `Failed to create entry: ${entryError.message}` }

  revalidatePath(`/race-night/${eventId}`)
  return {}
}

export async function startRace(eventId: string, raceId: string) {
  await getSupabase()
    .from('races')
    .update({ race_status: 'in_progress', started_at: new Date().toISOString() })
    .eq('id', raceId)
  revalidatePath(`/race-night/${eventId}`)
}

export async function setRaceFlag(eventId: string, raceId: string, flag: 'green' | 'yellow' | 'red') {
  const statusMap = { green: 'in_progress', yellow: 'in_progress', red: 'red_flagged' } as const
  await getSupabase().from('races').update({ race_status: statusMap[flag] }).eq('id', raceId)
  revalidatePath(`/race-night/${eventId}`)
}

export async function saveResults(
  eventId: string,
  raceId: string,
  results: { driverId: string; position: number | null; laps: number; status: string; payout?: number | null }[],
) {
  const supabase = getSupabase()

  await supabase.from('results').delete().eq('race_id', raceId)

  const inserts: ResultInsert[] = results.map((r) => ({
    race_id: raceId,
    driver_id: r.driverId,
    finishing_position: r.position,
    starting_position: null,
    laps_completed: r.laps,
    best_lap: null,
    total_time: null,
    status: (r.status as ResultInsert['status']) ?? 'confirmed',
    points_earned: null,
    payout: r.payout ?? null,
  }))

  await supabase.from('results').insert(inserts)
  await supabase
    .from('races')
    .update({ race_status: 'completed', completed_at: new Date().toISOString() })
    .eq('id', raceId)

  revalidatePath(`/race-night/${eventId}`)
}

export async function saveWeighIn(eventId: string, raceId: string, results: WeighInResult[]) {
  const event = await getEvent(eventId)
  const meta = parseMeta(event?.notes ?? null)
  if (!meta.weighIn) meta.weighIn = {}
  meta.weighIn[raceId] = results
  await saveMeta(eventId, meta, event?.notes ?? null)
  revalidatePath(`/race-night/${eventId}`)
}

export async function markEventComplete(eventId: string) {
  await getSupabase().from('events').update({ status: 'completed' }).eq('id', eventId)
  revalidatePath(`/race-night/${eventId}`)
}

export async function updateEventStatus(eventId: string, status: string) {
  await getSupabase().from('events').update({ status }).eq('id', eventId)
  revalidatePath(`/events/${eventId}`)
  revalidatePath('/events')
}
