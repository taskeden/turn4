import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { StartingGrid, type GridCar } from '@/components/broadcast/starting-grid'

// Public, full-screen broadcast display for casting to a TV/projector. Server-rendered
// from the event's current starting lineup. force-dynamic so it always reflects the
// latest grid (the page auto-refreshes via the meta refresh below).
export const dynamic = 'force-dynamic'

type RaceRow = {
  id: string
  race_type: string | null
  race_number: number | null
  event_classes: { classes: { name: string } | { name: string }[] | null } | null
  lineups: Array<{
    starting_position: number
    entries: {
      car_number: string | null
      driver_id: string | null
      drivers: { first_name: string; last_name: string } | { first_name: string; last_name: string }[] | null
    } | null
  }>
}

export default async function BroadcastPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params
  const supabase = createAdminClient()

  const { data: event } = await supabase
    .from('events')
    .select('id, name, event_date, tenant_id')
    .eq('id', eventId)
    .single()
  if (!event) notFound()

  const [{ data: tenant }, { data: racesRaw }] = await Promise.all([
    supabase.from('tenants').select('name').eq('id', event.tenant_id).single(),
    supabase
      .from('races')
      .select(
        'id, race_type, race_number, created_at, event_classes(classes(name, sort_order)), lineups(starting_position, entries(car_number, driver_id, drivers(first_name, last_name)))',
      )
      .eq('event_id', eventId)
      .order('created_at'),
  ])

  const races = (racesRaw ?? []) as unknown as RaceRow[]
  const withLineup = races.filter((r) => (r.lineups?.length ?? 0) > 0)
  // Prefer the feature grid; otherwise the most recently created race that has a lineup.
  const race = withLineup.find((r) => r.race_type === 'feature') ?? withLineup[withLineup.length - 1] ?? null

  // Car colours so each bracket is drawn in the driver's colour.
  const driverIds = (race?.lineups ?? [])
    .map((l) => l.entries?.driver_id)
    .filter((v): v is string => Boolean(v))
  const colorByDriver: Record<string, string> = {}
  if (driverIds.length > 0) {
    const { data: cars } = await supabase
      .from('cars')
      .select('driver_id, color')
      .in('driver_id', driverIds)
      .eq('is_primary', true)
    for (const c of (cars ?? []) as Array<{ driver_id: string; color: string | null }>) {
      colorByDriver[c.driver_id] = c.color ?? '#ff5a1f'
    }
  }

  const classVal = race?.event_classes?.classes
  const cls = Array.isArray(classVal) ? classVal[0] : classVal
  const className = cls?.name ?? ''
  const raceLabel = race
    ? `${className ? className + ' · ' : ''}${(race.race_type ?? 'Race').replace(/_/g, ' ')}${race.race_number ? ' ' + race.race_number : ''}`.trim()
    : ''

  const rows: GridCar[] = (race?.lineups ?? [])
    .map((l) => {
      const dv = l.entries?.drivers
      const d = Array.isArray(dv) ? dv[0] : dv
      return {
        startPos: l.starting_position,
        carNumber: l.entries?.car_number ?? null,
        driverName: d ? `${d.first_name} ${d.last_name}` : 'Driver',
        accent: l.entries?.driver_id ? colorByDriver[l.entries.driver_id] ?? null : null,
      }
    })
    .sort((a, b) => a.startPos - b.startPos)

  const tenantName = (tenant?.name as string | null) ?? 'Race Night'

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col text-white" style={{ background: '#1A1A1A' }}>
      {/* refresh the grid every 5s so the TV stays current as the director updates it */}
      <meta httpEquiv="refresh" content="5" />

      {/* top bar */}
      <header className="shrink-0 flex items-center justify-between gap-4 px-[3vw] py-[2vh] border-b border-white/10" style={{ background: 'rgba(0,0,0,0.3)' }}>
        <div className="min-w-0">
          <div className="font-display uppercase tracking-wide leading-[1.25] truncate pb-[0.12em]" style={{ fontSize: 'clamp(1.2rem,3.2vw,3rem)' }}>
            {tenantName}
          </div>
          <div className="uppercase tracking-[0.2em] truncate" style={{ color: 'rgba(232,224,208,0.5)', fontSize: 'clamp(0.6rem,1.2vw,1.1rem)' }}>
            {event.name}
          </div>
        </div>
        <div className="flex items-center gap-[1.5vw] shrink-0">
          <span className="font-display uppercase tracking-wide" style={{ color: '#ff5a1f', fontSize: 'clamp(1rem,2.6vw,2.4rem)' }}>
            Starting Grid
          </span>
          <span
            className="flex items-center gap-2 rounded-full px-[1.2vw] py-[0.8vh] font-bold uppercase tracking-widest text-white animate-race-pulse"
            style={{ background: '#E11D2A', fontSize: 'clamp(0.7rem,1.4vw,1.4rem)' }}
          >
            <span className="rounded-full bg-white" style={{ width: '1vh', height: '1vh' }} /> Live
          </span>
        </div>
      </header>

      {/* grid */}
      <main className="flex-1 min-h-0 overflow-hidden px-[3vw] py-[2.5vh] flex flex-col">
        {raceLabel && (
          <div className="mb-[1.5vh] font-display uppercase tracking-wide" style={{ fontSize: 'clamp(1.1rem,2.6vw,2.4rem)' }}>
            {raceLabel}
          </div>
        )}
        {rows.length > 0 ? (
          <StartingGrid rows={rows} />
        ) : (
          <div className="flex-1 grid place-items-center">
            <p className="font-display uppercase tracking-wide" style={{ color: 'rgba(232,224,208,0.5)', fontSize: 'clamp(1.2rem,3vw,2.6rem)' }}>
              Lineup posting soon
            </p>
          </div>
        )}
      </main>
    </div>
  )
}
