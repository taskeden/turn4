import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { RaceNightClient } from './client'
import type { RaceNightData, RaceNightMeta, RaceNightStage, PreRegistrationRow } from '@/components/race-night/types'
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

  const [eventResult, entriesResult, eventClassesResult, racesResult, preRegsResult] = await Promise.all([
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
        purse:total_purse,
        laps:heat_race_laps,
        status,
        classes (
          id,
          name,
          short_name,
          color,
          sort_order,
          min_weight:weight_min_lbs
        )
      `)
      .eq('event_id', eventId),
    supabase
      .from('races')
      .select('*, lineups(*, entries(car_number, driver_id, drivers(first_name, last_name))), results(*, drivers(first_name, last_name)), event_classes(*, classes(id, name, sort_order, min_weight:weight_min_lbs))')
      .eq('event_id', eventId)
      .order('created_at'),
    supabase
      .from('registrations')
      .select('id, class_id, driver_id, status, drivers(first_name, last_name), classes(name)')
      .eq('event_id', eventId)
      .eq('status', 'registered'),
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
    if (c.driver_id) carColorMap[c.driver_id as string] = (c.color as string) ?? '#ff5a1f'
  }

  const allEntries = rawEntries.map(e => ({
    ...e,
    car_color: carColorMap[(e as unknown as Record<string, unknown>).driver_id as string] ?? '#ff5a1f',
  }))

  // Derive stage from DB (event_classes.status) — source of truth
  const classStatus = eventClasses[0]?.status as string | null | undefined
  meta.stage = deriveStage(classStatus, meta)

  // Server-computed count based on actual DB status. Must match the client's
  // isCheckedIn() which treats both 'checked_in' and 'confirmed' as checked in —
  // otherwise the "Start Qualifying" button stays disabled while the list shows
  // drivers as checked in.
  const checkedInCount = allEntries.filter(e => {
    const s = e.status as string
    return s === 'checked_in' || s === 'confirmed'
  }).length

  type RawPreReg = {
    id: string
    class_id: string
    driver_id: string | null
    status: string
    drivers: { first_name: string; last_name: string } | null
    classes: { name: string } | null
  }

  const preRegistrations: PreRegistrationRow[] = ((preRegsResult.data ?? []) as unknown as RawPreReg[]).map(r => ({
    id: r.id,
    class_id: r.class_id,
    driver_id: r.driver_id,
    status: r.status,
    driver_name: r.drivers ? `${r.drivers.first_name} ${r.drivers.last_name}` : 'Unknown',
    class_name: r.classes?.name ?? 'Unknown',
  }))

  // The races query uses `.select('*')`, which returns the real DB column names
  // (status / laps_scheduled / laps_complete). The race-night components and the
  // RaceNightData type read the app-side aliases (race_status / scheduled_laps /
  // laps_completed), so map them here. Nested results expose laps_completed too.
  const mappedRaces = ((racesResult.data ?? []) as unknown as Record<string, unknown>[]).map(r => {
    const ec = r.event_classes as Record<string, unknown> | null
    return {
      ...r,
      race_status: r.status,
      scheduled_laps: r.laps_scheduled,
      laps_completed: r.laps_complete,
      results: (((r.results as Record<string, unknown>[]) ?? [])).map(res => ({
        ...res,
        laps_completed: res.laps_complete,
      })),
      // lineups are entry-based; flatten the embedded entry so components can read
      // lineup.drivers / lineup.car_number / lineup.driver_id directly
      lineups: (((r.lineups as Record<string, unknown>[]) ?? [])).map(l => {
        const ent = l.entries as Record<string, unknown> | null
        return {
          ...l,
          car_number: ent?.car_number ?? null,
          driver_id: ent?.driver_id ?? null,
          drivers: ent?.drivers ?? null,
        }
      }),
      event_classes: ec
        ? { ...ec, purse: ec.total_purse, laps: ec.heat_race_laps }
        : ec,
    }
  })

  const data: RaceNightData = {
    event: eventResult.data,
    entries: allEntries,
    eventClasses,
    races: mappedRaces as unknown as RaceNightData['races'],
    meta,
    checkedInCount,
    preRegistrations,
  }

  return <RaceNightClient data={data} />
}
