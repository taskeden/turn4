import { createClient, createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { formatDateShort, formatCurrency } from '@/lib/utils'
import { DashboardStats } from '../home-stats'
import { StartRaceNightButton } from '../home-start-button'
import { redirect } from 'next/navigation'

// ─── Prop types passed to display components ──────────────────────────────────

interface UpcomingEvent {
  id: string
  name: string
  start_date: string
  status: string
  event_type: string
}

interface RecentEvent {
  id: string
  name: string
  start_date: string
  winner: string | null
}

interface StandingRow {
  driverId: string
  position: number
  pointsTotal: number
  eventsStarted: number
  wins: number
  top5s: number
  pointsBehind: number | null
  positionChange: number | null
  driverName: string
  carNumber: string | null
}

// ─── Display components (server-rendered, no client state) ────────────────────

const EVENT_TYPE_LABEL: Record<string, string> = {
  points_race: 'Points Race',
  test_and_tune: 'Test & Tune',
  practice_session: 'Practice',
  special_event: 'Special Event',
}

function UpcomingEvents({ events }: { events: UpcomingEvent[] }) {
  if (events.length === 0) {
    return (
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.06]">
          <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Upcoming Events</h2>
        </div>
        <div className="px-6 py-12 text-center">
          <p className="text-zinc-600 text-sm">No upcoming events scheduled.</p>
          <a href="/events/new" className="text-xs text-[#22C55E] hover:text-red-400 mt-2 inline-block transition-colors">
            Schedule a race night →
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
      <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between">
        <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Upcoming Events</h2>
        <a href="/events" className="text-xs font-semibold text-[#22C55E] hover:text-red-400 transition-colors">
          All events →
        </a>
      </div>
      <div className="divide-y divide-white/[0.04]">
        {events.map((event) => {
          const d = new Date(event.start_date)
          const isLive = event.status === 'in_progress'
          const isOpen = event.status === 'registration_open'
          return (
            <a
              key={event.id}
              href={`/events/${event.id}`}
              className="flex items-center gap-5 px-6 py-4 hover:bg-white/[0.02] transition-colors group"
            >
              <div className="text-center w-9 flex-shrink-0">
                <div className="text-[9px] font-bold text-zinc-600 tracking-wider uppercase">
                  {d.toLocaleDateString('en-US', { month: 'short' })}
                </div>
                <div className="text-2xl font-black text-white leading-tight">{d.getDate()}</div>
              </div>
              <div className="w-px h-10 bg-zinc-800 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate">{event.name}</p>
                <p className="text-xs text-zinc-600 mt-0.5">
                  {d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                  <span className="mx-1.5">·</span>
                  {EVENT_TYPE_LABEL[event.event_type] ?? event.event_type.replace(/_/g, ' ')}
                </p>
              </div>
              {isLive ? (
                <span className="flex items-center gap-1.5 text-xs font-bold text-yellow-400 bg-yellow-950/60 border border-yellow-900/50 px-2 py-0.5 rounded flex-shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-pulse" />
                  LIVE
                </span>
              ) : isOpen ? (
                <span className="text-xs font-medium text-green-400 bg-green-950/60 border border-green-900/40 px-2 py-0.5 rounded flex-shrink-0">
                  Open
                </span>
              ) : null}
            </a>
          )
        })}
      </div>
    </div>
  )
}

function RecentResults({ events }: { events: RecentEvent[] }) {
  if (events.length === 0) {
    return (
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.06]">
          <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Recent Results</h2>
        </div>
        <div className="px-6 py-12 text-center">
          <p className="text-zinc-600 text-sm">No completed events yet this season.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
      <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between">
        <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Recent Results</h2>
        <a href="/events" className="text-xs font-semibold text-[#22C55E] hover:text-red-400 transition-colors">
          All events →
        </a>
      </div>
      <div className="divide-y divide-white/[0.04]">
        {events.map((event) => (
          <a
            key={event.id}
            href={`/events/${event.id}`}
            className="flex items-center justify-between gap-4 px-6 py-4 hover:bg-white/[0.02] transition-colors group"
          >
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white truncate">{event.name}</p>
              <p className="text-xs text-zinc-600 mt-0.5">{formatDateShort(event.start_date)}</p>
            </div>
            {event.winner && (
              <div className="text-right flex-shrink-0">
                <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Winner</p>
                <p className="text-sm font-semibold text-yellow-400">{event.winner}</p>
              </div>
            )}
            <svg
              className="w-4 h-4 text-zinc-700 group-hover:text-zinc-400 transition-colors flex-shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          </a>
        ))}
      </div>
    </div>
  )
}

function PositionChangeIcon({ change }: { change: number | null }) {
  if (change === null || change === 0) {
    return <span className="text-zinc-700 text-xs font-bold">—</span>
  }
  if (change > 0) {
    return (
      <span className="flex items-center gap-0.5 text-green-400 text-xs font-bold">
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
        </svg>
        {change}
      </span>
    )
  }
  return (
    <span className="flex items-center gap-0.5 text-red-400 text-xs font-bold">
      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
      </svg>
      {Math.abs(change)}
    </span>
  )
}

function PointsLeaders({ standings }: { standings: StandingRow[] }) {
  if (standings.length === 0) {
    return (
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.06]">
          <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Points Leaders</h2>
        </div>
        <div className="px-6 py-12 text-center">
          <p className="text-zinc-600 text-sm">No points standings yet.</p>
          <a href="/points" className="text-xs text-[#22C55E] hover:text-red-400 mt-2 inline-block transition-colors">
            Set up a season →
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
      <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between">
        <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Points Leaders</h2>
        <a href="/points" className="text-xs font-semibold text-[#22C55E] hover:text-red-400 transition-colors">
          Full standings →
        </a>
      </div>
      <div className="divide-y divide-white/[0.03]">
        {standings.map((s, i) => (
          <div
            key={s.driverId}
            className={`flex items-center gap-4 px-6 py-3.5 ${i === 0 ? 'bg-yellow-950/20' : ''}`}
          >
            {/* Position */}
            <div className="w-6 text-center flex-shrink-0">
              <span className={`text-sm font-black ${i === 0 ? 'text-yellow-400' : 'text-zinc-500'}`}>
                {s.position}
              </span>
            </div>

            {/* Car number */}
            {s.carNumber && (
              <div className="w-10 text-center flex-shrink-0">
                <span className="text-lg font-black text-white font-mono leading-none">
                  {s.carNumber}
                </span>
              </div>
            )}

            {/* Driver name */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white truncate">{s.driverName}</p>
              <p className="text-[10px] text-zinc-600">
                {s.wins}W · {s.top5s} top-5 · {s.eventsStarted} starts
              </p>
            </div>

            {/* Points + behind */}
            <div className="text-right flex-shrink-0">
              <p className="text-base font-black text-white tabular-nums">{s.pointsTotal}</p>
              {s.pointsBehind !== null && s.pointsBehind > 0 ? (
                <p className="text-[10px] text-zinc-600 tabular-nums">-{s.pointsBehind}</p>
              ) : (
                <p className="text-[10px] text-yellow-600 font-bold">Leader</p>
              )}
            </div>

            {/* Position change */}
            <div className="w-8 text-right flex-shrink-0">
              <PositionChangeIcon change={s.positionChange} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function DashboardPage() {
  // Redirect platform admins to their own space
  const authClient = await createClient()
  const { data: { user: authUser } } = await authClient.auth.getUser()
  if (authUser) {
    const adminClient2 = createAdminClient()
    const { data: roleProfile } = await adminClient2
      .from('profiles')
      .select('role')
      .eq('id', authUser.id)
      .single()
    if (roleProfile?.role === 'admin' || roleProfile?.role === 'super_admin') {
      redirect('/admin')
    }
  }

  const supabase = createAdminClient()
  const activeTenantId = await getActiveTenantId()
  const today = new Date().toISOString()

  const [
    tenantResult,
    driverCountResult,
    raceNightCountResult,
    financialsResult,
    upcomingResult,
    recentEventsResult,
    standingsResult,
  ] = await Promise.all([
    supabase.from('tenants').select('name').eq('id', activeTenantId).single(),

    supabase
      .from('driver_track_history')
      .select('*', { count: 'exact', head: true })
      .eq('tenant_id', activeTenantId),

    supabase
      .from('events')
      .select('*', { count: 'exact', head: true })
      .eq('tenant_id', activeTenantId)
      .eq('status', 'complete')
      .gte('event_date', `${new Date().getFullYear()}-01-01`),

    supabase
      .from('event_financials')
      .select('purse_paid_out')
      .eq('tenant_id', activeTenantId),

    supabase
      .from('events')
      .select('id, name, event_date, status, event_type')
      .eq('tenant_id', activeTenantId)
      .gte('event_date', today.slice(0, 10))
      .in('status', ['published', 'registration_open', 'draft'])
      .order('event_date', { ascending: true })
      .limit(3),

    supabase
      .from('events')
      .select('id, name, event_date')
      .eq('tenant_id', activeTenantId)
      .eq('status', 'complete')
      .order('event_date', { ascending: false })
      .limit(3),

    supabase
      .from('points_standings')
      .select('position, points_total, events_started, wins, top5s, points_behind_leader, position_change, driver_id, drivers(first_name, last_name, avatar_url)')
      .eq('tenant_id', activeTenantId)
      .order('position', { ascending: true })
      .limit(5),
  ])

  const tenantName = (tenantResult.data?.name as string | null) ?? 'My Track'

  // ── Stat values ──────────────────────────────────────────────────────────────

  const driverCount = driverCountResult.count ?? 0
  const raceNightCount = raceNightCountResult.count ?? 0
  const totalPurse = (financialsResult.data ?? []).reduce(
    (sum, f) => sum + (Number(f.purse_paid_out) || 0),
    0,
  )

  // ── Upcoming events ──────────────────────────────────────────────────────────

  const upcomingEvents: UpcomingEvent[] = (upcomingResult.data ?? []).map((e) => ({
    id: e.id as string,
    name: e.name as string,
    start_date: e.event_date as string,
    status: e.status as string,
    event_type: e.event_type as string,
  }))

  // ── Recent events + feature winners ─────────────────────────────────────────

  const recentRaw = recentEventsResult.data ?? []
  const recentEventIds = recentRaw.map((e) => e.id as string)

  const winnerByEventId: Record<string, string> = {}

  if (recentEventIds.length > 0) {
    const { data: winnerData, error: winnerError } = await supabase
      .from('results')
      .select('event_id, finishing_position, races(race_type), drivers(first_name, last_name)')
      .in('event_id', recentEventIds)
      .eq('finishing_position', 1)
      .eq('tenant_id', activeTenantId)

    if (winnerError) {
      console.error('[dashboard] feature winners:', winnerError.message)
    }

    for (const r of winnerData ?? []) {
      const racesVal = r.races as { race_type: string } | { race_type: string }[] | null
      const raceType = Array.isArray(racesVal) ? racesVal[0]?.race_type : racesVal?.race_type
      if (raceType !== 'feature') continue
      type DriverShape = { first_name: string; last_name: string }
      const driversVal = r.drivers as DriverShape | DriverShape[] | null
      const d = Array.isArray(driversVal) ? driversVal[0] ?? null : driversVal
      if (d && r.event_id) {
        winnerByEventId[r.event_id as string] = `${d.first_name} ${d.last_name}`
      }
    }
  }

  const recentEvents: RecentEvent[] = recentRaw.map((e) => ({
    id: e.id as string,
    name: e.name as string,
    start_date: e.event_date as string,
    winner: winnerByEventId[e.id as string] ?? null,
  }))

  // ── Points standings — fetch primary car numbers separately ─────────────────

  if (standingsResult.error) {
    console.error('[dashboard] points_standings:', standingsResult.error.message)
  }

  const standingsRaw = standingsResult.data ?? []
  const driverIds = standingsRaw.map((s) => s.driver_id as string).filter(Boolean)

  const carByDriverId: Record<string, string> = {}
  if (driverIds.length > 0) {
    const { data: carsData, error: carsError } = await supabase
      .from('cars')
      .select('driver_id, car_number')
      .in('driver_id', driverIds)
      .eq('is_primary', true)
    if (carsError) {
      console.error('[dashboard] cars:', carsError.message)
    }
    for (const car of carsData ?? []) {
      if (car.driver_id) carByDriverId[car.driver_id as string] = car.car_number as string
    }
  }

  type DriverShape = { first_name: string; last_name: string; avatar_url: string | null }

  const standings: StandingRow[] = standingsRaw.map((s, i) => {
    const driversRaw = s.drivers as DriverShape | DriverShape[] | null
    const driver = Array.isArray(driversRaw) ? (driversRaw[0] ?? null) : driversRaw
    const driverId = s.driver_id as string

    return {
      driverId,
      position: (s.position as number | null) ?? i + 1,
      pointsTotal: (s.points_total as number | null) ?? 0,
      eventsStarted: (s.events_started as number | null) ?? 0,
      wins: (s.wins as number | null) ?? 0,
      top5s: (s.top5s as number | null) ?? 0,
      pointsBehind: (s.points_behind_leader as number | null) ?? null,
      positionChange: (s.position_change as number | null) ?? null,
      driverName: driver ? `${driver.first_name} ${driver.last_name}` : 'Unknown',
      carNumber: carByDriverId[driverId] ?? null,
    }
  })

  // ── Render ───────────────────────────────────────────────────────────────────

  const now = new Date()
  const dateStr = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })

  const isNewTrack = driverCount === 0 && raceNightCount === 0 && upcomingEvents.length === 0

  return (
    <div className="p-8 max-w-5xl space-y-8">
      <div>
        <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">{dateStr}</p>
        <h1 className="text-3xl font-black text-white tracking-tight">
          {now.getDay() === 6 ? 'Race night.' : 'Dashboard'}
        </h1>
        <p className="text-zinc-500 text-sm mt-1">{tenantName}</p>
      </div>

      {isNewTrack ? (
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-8">
          <h2 className="text-xl font-black text-white mb-2">Welcome to Turn4, {tenantName}!</h2>
          <p className="text-zinc-400 text-sm mb-8">Let&apos;s get your first race night set up. Here&apos;s where to start:</p>
          <div className="grid gap-3 max-w-md">
            <a href="/events/new" className="flex items-center gap-4 bg-[#22C55E] hover:opacity-90 transition-opacity rounded-xl px-5 py-4">
              <span className="text-2xl">🏁</span>
              <div>
                <p className="font-black text-black text-base">Create Your First Event</p>
                <p className="text-black/60 text-xs">Set a date, open registration</p>
              </div>
            </a>
            <a href="/dashboard/drivers" className="flex items-center gap-4 bg-zinc-800 hover:bg-zinc-700 transition-colors rounded-xl px-5 py-4">
              <span className="text-2xl">🪖</span>
              <div>
                <p className="font-black text-white text-base">Add Your Drivers</p>
                <p className="text-zinc-400 text-xs">Build your driver roster</p>
              </div>
            </a>
            <a href="/settings" className="flex items-center gap-4 bg-zinc-800 hover:bg-zinc-700 transition-colors rounded-xl px-5 py-4">
              <span className="text-2xl">⚙️</span>
              <div>
                <p className="font-black text-white text-base">Customize Your Track Page</p>
                <p className="text-zinc-400 text-xs">Logo, colors, description</p>
              </div>
            </a>
          </div>
        </div>
      ) : (
        <>
          <DashboardStats
            driverCount={driverCount}
            raceNightCount={raceNightCount}
            totalPurse={totalPurse}
          />

          <StartRaceNightButton />

          <div className="grid grid-cols-5 gap-6">
            <div className="col-span-3">
              <UpcomingEvents events={upcomingEvents} />
            </div>
            <div className="col-span-2">
              <PointsLeaders standings={standings} />
            </div>
          </div>

          <RecentResults events={recentEvents} />
        </>
      )}
    </div>
  )
}
