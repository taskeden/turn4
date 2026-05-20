'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { RaceNightMeta, RaceNightStage, WeighInResult } from '@/components/race-night/types'
import type { RaceInsert, ResultInsert, LineupInsert } from '@/types/database'

async function getEvent(eventId: string) {
  const supabase = await createClient()
  const { data } = await supabase.from('events').select('notes').eq('id', eventId).single()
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
  const supabase = await createClient()
  let base: Record<string, unknown> = {}
  if (existingNotes) {
    try { base = JSON.parse(existingNotes) } catch { /* ignore */ }
  }
  const notes = JSON.stringify({ ...base, raceNight: meta })
  await supabase.from('events').update({ notes }).eq('id', eventId)
}

export async function setStage(eventId: string, stage: RaceNightStage) {
  const event = await getEvent(eventId)
  const meta = parseMeta(event?.notes ?? null)
  meta.stage = stage
  await saveMeta(eventId, meta, event?.notes ?? null)
  revalidatePath(`/race-night/${eventId}`)
}

export async function checkInEntry(eventId: string, entryId: string, checked: boolean) {
  const supabase = await createClient()
  await supabase
    .from('entries')
    .update({ status: checked ? 'confirmed' : 'pending' })
    .eq('id', entryId)
  revalidatePath(`/race-night/${eventId}`)
}

export async function lockPillDraw(eventId: string, classId: string, entryIds: string[]) {
  const event = await getEvent(eventId)
  const meta = parseMeta(event?.notes ?? null)

  // Fisher-Yates shuffle to assign pill numbers 1..N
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
  const supabase = await createClient()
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

export async function startRace(eventId: string, raceId: string) {
  const supabase = await createClient()
  await supabase
    .from('races')
    .update({ race_status: 'in_progress', started_at: new Date().toISOString() })
    .eq('id', raceId)
  revalidatePath(`/race-night/${eventId}`)
}

export async function setRaceFlag(eventId: string, raceId: string, flag: 'green' | 'yellow' | 'red') {
  const supabase = await createClient()
  const statusMap = { green: 'in_progress', yellow: 'in_progress', red: 'red_flagged' } as const
  await supabase.from('races').update({ race_status: statusMap[flag] }).eq('id', raceId)
  revalidatePath(`/race-night/${eventId}`)
}

export async function saveResults(
  eventId: string,
  raceId: string,
  results: { driverId: string; position: number | null; laps: number; status: string; payout?: number | null }[],
) {
  const supabase = await createClient()

  // Delete existing results for this race first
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
  const supabase = await createClient()
  await supabase.from('events').update({ status: 'completed' }).eq('id', eventId)
  revalidatePath(`/race-night/${eventId}`)
}
