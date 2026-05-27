import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { RaceNightClient } from './client'
import type { RaceNightData, RaceNightMeta, RaceNightStage } from '@/components/race-night/types'
import { DEFAULT_META } from '@/components/race-night/types'

function parseMeta(settings: Record<string, unknown> | null | undefined): RaceNightMeta {
  if (!settings) return { ...DEFAULT_META }
  const raceNight = settings.raceNight as Partial<RaceNightMeta> | undefined
  return raceNight ? { ...DEFAULT_META, ...raceNight } : { ...DEFAULT_META }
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
        purse,
        laps,
        status,
        classes (
          id,
          name,
          short_name,
          color,
          sort_order,
          min_weight
        )
      `)
      .eq('event_id', eventId),
    supabase
      .from('races')
      .select('*, lineups(*, drivers(first_name, last_name)), results(*, drivers(first_name, last_name)), event_classes(*, classes(id, name, sort_order, min_weight))')
      .eq('event_id', eventId)
      .order('created_at'),
  ])

  if (!eventResult.data) notFound()

  const meta = parseMeta(eventResult.data.settings)
  const eventClasses = (eventClassesResult.data ?? []) as unknown as RaceNightData['eventClasses']
  const rawEntries = (entriesResult.data ?? []) as RaceNightData['entries']

  // Fetch car colors for all drivers so car numbers show in their color
  const driverIds = rawEntries.map(e => (e as unknown as Record<string, unknown>).driver_id as string).filter(Boolean)
  const { data: carsData } = driverIds.length > 0
    ? await supabase
        .from('cars')
        .select('driver_id, color')
        .in('driver_id', driverIds)
        .eq('is_primary', true)
    : { data: [] }

  const carColorMap: Record<string, string> = {}
  for (const car of carsData ?? []) {
    const c = car as Record<string, unknown>
    if (c.driver_id) carColorMap[c.driver_id as string] = (c.color as string) ?? '#E8651A'
  }

  const allEntries = rawEntries.map(e => ({
    ...e,
    car_color: carColorMap[(e as unknown as Record<string, unknown>).driver_id as string] ?? '#E8651A',
  }))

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
