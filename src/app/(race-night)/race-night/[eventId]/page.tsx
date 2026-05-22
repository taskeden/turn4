import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { RaceNightClient } from './client'
import type { RaceNightData, RaceNightMeta, RaceNightStage } from '@/components/race-night/types'
import { DEFAULT_META } from '@/components/race-night/types'

function parseMeta(notes: string | null): RaceNightMeta {
  if (!notes) return { ...DEFAULT_META }
  try {
    const parsed = JSON.parse(notes)
    return parsed.raceNight ?? { ...DEFAULT_META }
  } catch {
    return { ...DEFAULT_META }
  }
}

function deriveStage(classStatus: string | null | undefined, meta: RaceNightMeta): RaceNightStage {
  switch (classStatus) {
    case 'hot_laps': return 'hotlaps'
    case 'heat_races':
      // Use meta sub-stage for lineups vs results distinction
      if (meta.stage === 'heat_results') return 'heat_results'
      return 'heat_lineups'
    case 'b_main': return 'bmain'
    case 'feature': return 'feature'
    case 'complete': return 'payouts'
    default: return 'checkin'
  }
}

export default async function RaceNightPage({
  params,
}: {
  params: Promise<{ eventId: string }>
}) {
  const { eventId } = await params
  const supabase = createAdminClient()

  const [eventResult, entriesResult, eventClassesResult, racesResult] = await Promise.all([
    supabase.from('events').select('*').eq('id', eventId).single(),
    supabase
      .from('entries')
      .select('*, drivers(first_name, last_name)')
      .eq('event_id', eventId)
      .order('car_number'),
    supabase
      .from('event_classes')
      .select(`
        id,
        class_id,
        entry_fee,
        status,
        classes (
          id,
          name,
          short_name,
          color
        )
      `)
      .eq('event_id', eventId)
      .eq('tenant_id', 'b2000000-0000-0000-0000-000000000001'),
    supabase
      .from('races')
      .select('*, lineups(*, drivers(first_name, last_name)), results(*, drivers(first_name, last_name)), event_classes(*, classes(id, name, sort_order, min_weight))')
      .eq('event_id', eventId)
      .order('created_at'),
  ])

  if (!eventResult.data) notFound()

  const meta = parseMeta(eventResult.data.notes)
  const eventClasses = (eventClassesResult.data ?? []) as unknown as RaceNightData['eventClasses']
  const allEntries = (entriesResult.data ?? []) as RaceNightData['entries']

  // Derive stage from DB (event_classes.status) — source of truth
  const classStatus = eventClasses[0]?.status as string | null | undefined
  meta.stage = deriveStage(classStatus, meta)

  // Server-computed count based on actual DB status
  const checkedInCount = allEntries.filter(e => (e.status as string) === 'checked_in').length

  const data: RaceNightData = {
    event: eventResult.data,
    entries: allEntries,
    eventClasses,
    races: (racesResult.data ?? []) as unknown as RaceNightData['races'],
    meta,
    checkedInCount,
  }

  return <RaceNightClient data={data} />
}
