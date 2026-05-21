import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { RaceNightClient } from './client'
import type { RaceNightData, RaceNightMeta } from '@/components/race-night/types'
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

  const data: RaceNightData = {
    event: eventResult.data,
    entries: (entriesResult.data ?? []) as RaceNightData['entries'],
    eventClasses: (eventClassesResult.data ?? []) as unknown as RaceNightData['eventClasses'],
    races: (racesResult.data ?? []) as unknown as RaceNightData['races'],
    meta: parseMeta(eventResult.data.notes),
  }

  return <RaceNightClient data={data} />
}
