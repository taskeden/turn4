import { NextResponse, type NextRequest } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ trackSlug: string; eventId: string }> },
) {
  const { trackSlug, eventId } = await params
  const supabase = createServiceClient()

  const { data: tenant } = await supabase
    .from('tenants')
    .select('id, name, slug')
    .eq('slug', trackSlug)
    .eq('is_active', true)
    .single()

  if (!tenant) {
    return NextResponse.json({ error: 'Track not found' }, { status: 404 })
  }

  // Verify the event belongs to this tenant
  const { data: event } = await supabase
    .from('events')
    .select('id, name, description, event_type, status, event_date, notes')
    .eq('id', eventId)
    .eq('tenant_id', tenant.id)
    .single()

  if (!event) {
    return NextResponse.json({ error: 'Event not found' }, { status: 404 })
  }

  // Get all races for this event with lineups + results + drivers
  const { data: races } = await supabase
    .from('races')
    .select(`
      id, race_type, race_status:status, race_number, scheduled_laps:laps_scheduled, laps_completed:laps_complete,
      event_classes(class_id, classes(id, name, sort_order)),
      lineups(starting_position, car_number, drivers(id, first_name, last_name)),
      results(
        finishing_position, laps_completed:laps_complete, status, payout,
        drivers(id, first_name, last_name)
      )
    `)
    .eq('event_id', eventId)
    .order('created_at')

  type RawDriver = { id: string; first_name: string; last_name: string }
  type RawResult = {
    finishing_position: number | null
    laps_completed: number
    status: string
    payout: number | null
    drivers: RawDriver | null
  }
  type RawLineup = {
    starting_position: number
    car_number: string | null
    drivers: RawDriver | null
  }
  type RawRace = {
    id: string
    race_type: string
    race_status: string
    race_number: number | null
    scheduled_laps: number | null
    laps_completed: number
    event_classes: { class_id: string; classes: { id: string; name: string; sort_order: number }[] | null } | null
    lineups: RawLineup[]
    results: RawResult[]
  }

  // Fetch car numbers
  const allDriverIds = new Set<string>()
  for (const race of (races ?? []) as unknown as RawRace[]) {
    for (const r of race.results ?? []) { if (r.drivers?.id) allDriverIds.add(r.drivers.id) }
    for (const l of race.lineups ?? []) { if (l.drivers?.id) allDriverIds.add(l.drivers.id) }
  }
  const { data: cars } = allDriverIds.size > 0
    ? await supabase.from('cars').select('driver_id, number').in('driver_id', [...allDriverIds]).eq('is_active', true)
    : { data: [] }
  const carMap = new Map<string, string>()
  for (const c of cars ?? []) carMap.set(c.driver_id, c.number)

  // Group races by class and type
  const classMap = new Map<string, {
    class: string
    class_id: string
    sort_order: number
    heats: object[]
    bmain: object | null
    feature: object | null
  }>()

  for (const race of (races ?? []) as unknown as RawRace[]) {
    const ec = race.event_classes
    const cls = Array.isArray(ec?.classes) ? ec?.classes[0] : ec?.classes as unknown as { id: string; name: string; sort_order: number } | null
    const classId = cls?.id ?? race.event_classes?.class_id ?? 'unknown'
    const className = cls?.name ?? 'Unknown'
    const sortOrder = cls?.sort_order ?? 99

    if (!classMap.has(classId)) {
      classMap.set(classId, { class: className, class_id: classId, sort_order: sortOrder, heats: [], bmain: null, feature: null })
    }

    const entry = classMap.get(classId)!

    const formatResults = (results: RawResult[]) =>
      [...results]
        .sort((a, b) => (a.finishing_position ?? 99) - (b.finishing_position ?? 99))
        .map(r => ({
          position: r.finishing_position,
          name: r.drivers ? [r.drivers.first_name, r.drivers.last_name].filter(Boolean).join(' ') : 'Unknown',
          number: r.drivers?.id ? (carMap.get(r.drivers.id) ?? null) : null,
          laps: r.laps_completed,
          status: r.status,
          payout: r.payout ? Number(r.payout) : null,
        }))

    const formatLineup = (lineups: RawLineup[]) =>
      [...lineups]
        .sort((a, b) => a.starting_position - b.starting_position)
        .map(l => ({
          starting_position: l.starting_position,
          name: l.drivers ? [l.drivers.first_name, l.drivers.last_name].filter(Boolean).join(' ') : 'Unknown',
          number: l.car_number ?? (l.drivers?.id ? carMap.get(l.drivers.id) : null) ?? null,
        }))

    const raceData = {
      id: race.id,
      number: race.race_number,
      status: race.race_status,
      scheduled_laps: race.scheduled_laps,
      laps_completed: race.laps_completed,
      lineup: formatLineup(race.lineups ?? []),
      results: formatResults(race.results ?? []),
    }

    if (race.race_type === 'heat') entry.heats.push(raceData)
    else if (race.race_type === 'qualifier') entry.bmain = raceData
    else if (race.race_type === 'feature') entry.feature = raceData
  }

  const classes = [...classMap.values()].sort((a, b) => a.sort_order - b.sort_order)

  return NextResponse.json(
    {
      track: tenant.name,
      slug: tenant.slug,
      event: {
        id: event.id,
        name: event.name,
        description: event.description,
        type: event.event_type,
        date: event.event_date,
        status: event.status,
        notes: event.notes,
      },
      classes,
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=120',
        'Access-Control-Allow-Origin': '*',
      },
    },
  )
}
