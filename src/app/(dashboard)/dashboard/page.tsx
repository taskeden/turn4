import { createClient, createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { formatDateShort, formatCurrency } from '@/lib/utils'
import { DashboardStats } from '../home-stats'
import { redirect } from 'next/navigation'

interface StandingRow {
  driverId: string
  position: number
  pointsTotal: number
  eventsStarted: number
  wins: number
  top5s: number
  pointsBehind: number | null
  driverName: string
  carNumber: string | null
  carColor: string | null
}

function getGreeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function daysUntil(dateStr: string): number {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const d = new Date(`${dateStr}T12:00:00`)
  return Math.ceil((d.getTime() - today.getTime()) / 86400000)
}

const QUICK_ACTIONS = [
  { href: '/dashboard/drivers', icon: '🪖', label: 'Add Driver' },
  { href: '/events/new', icon: '📅', label: 'Create Event' },
  { href: '/dashboard/drivers', icon: '📊', label: 'View Standings', href2: '/points' },
  { href: '/financials', icon: '💰', label: 'Financials' },
  { href: '/settings', icon: '⚙️', label: 'Track Settings' },
  { href: '/race-night', icon: '🏁', label: 'Race Night' },
]

export default async function DashboardPage() {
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
  const today = new Date().toISOString().slice(0, 10)
  const yearStart = `${new Date().getFullYear()}-01-01`

  const [
    tenantResult,
    driverCountResult,
    raceNightCountResult,
    financialsResult,
    upcomingResult,
    recentEventsResult,
    standingsResult,
    todayEventResult,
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
      .eq('status', 'completed')
      .gte('event_date', yearStart),

    supabase
      .from('event_financials')
      .select('total_purse, total_entries')
      .eq('tenant_id', activeTenantId),

    supabase
      .from('events')
      .select('id, name, event_date, status, event_type')
      .eq('tenant_id', activeTenantId)
      .gte('event_date', today)
      .in('status', ['published', 'registration_open', 'draft', 'open', 'in_progress'])
      .order('event_date', { ascending: true })
      .limit(3),

    supabase
      .from('events')
      .select('id, name, event_date')
      .eq('tenant_id', activeTenantId)
      .eq('status', 'completed')
      .order('event_date', { ascending: false })
      .limit(3),

    supabase
      .from('points_standings')
      .select('position, points_total, events_started, wins, top5s, points_behind_leader, driver_id')
      .eq('tenant_id', activeTenantId)
      .order('position', { ascending: true })
      .limit(5),

    // Check if there's a race tonight
    supabase
      .from('events')
      .select('id, name, status')
      .eq('tenant_id', activeTenantId)
      .eq('event_date', today)
      .neq('status', 'cancelled')
      .neq('status', 'completed')
      .limit(1)
      .maybeSingle(),
  ])

  const tenantName = (tenantResult.data?.name as string | null) ?? 'My Track'
  const driverCount = driverCountResult.count ?? 0
  const raceNightCount = raceNightCountResult.count ?? 0
  const financials = financialsResult.data ?? []
  const totalPurse = financials.reduce((sum, f) => sum + (Number((f as Record<string, unknown>).total_purse) || 0), 0)
  const avgAttendance = financials.length > 0
    ? Math.round(financials.reduce((sum, f) => sum + (Number((f as Record<string, unknown>).total_entries) || 0), 0) / financials.length)
    : 0

  const upcomingEvents = (upcomingResult.data ?? []) as Array<{
    id: string
    name: string
    event_date: string
    status: string
    event_type: string
  }>

  const recentRaw = recentEventsResult.data ?? []
  const recentEventIds = recentRaw.map(e => e.id as string)

  const winnerByEventId: Record<string, string> = {}
  if (recentEventIds.length > 0) {
    const { data: winnerData } = await supabase
      .from('results')
      .select('event_id, finishing_position, races(race_type), drivers(first_name, last_name)')
      .in('event_id', recentEventIds)
      .eq('finishing_position', 1)
      .eq('tenant_id', activeTenantId)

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

  const recentEvents = recentRaw.map(e => ({
    id: e.id as string,
    name: e.name as string,
    event_date: e.event_date as string,
    winner: winnerByEventId[e.id as string] ?? null,
  }))

  const standingsRaw = standingsResult.data ?? []
  const driverIds = standingsRaw.map(s => s.driver_id as string).filter(Boolean)
  const carByDriverId: Record<string, { number: string; color: string }> = {}
  if (driverIds.length > 0) {
    const { data: carsData } = await supabase
      .from('cars')
      .select('driver_id, car_number, color')
      .in('driver_id', driverIds)
      .eq('is_primary', true)
    for (const car of carsData ?? []) {
      if (car.driver_id) carByDriverId[car.driver_id as string] = {
        number: car.car_number as string,
        color: (car.color as string | null) ?? '#22C55E',
      }
    }
  }

  const driverIdsForNames = standingsRaw.map(s => s.driver_id as string).filter(Boolean)
  const driverNameMap: Record<string, string> = {}
  if (driverIdsForNames.length > 0) {
    const { data: driversData } = await supabase
      .from('drivers')
      .select('id, first_name, last_name')
      .in('id', driverIdsForNames)
    for (const d of driversData ?? []) {
      driverNameMap[d.id as string] = `${d.first_name} ${d.last_name}`
    }
  }

  const standings: StandingRow[] = standingsRaw.map((s, i) => ({
    driverId: s.driver_id as string,
    position: (s.position as number | null) ?? i + 1,
    pointsTotal: (s.points_total as number | null) ?? 0,
    eventsStarted: (s.events_started as number | null) ?? 0,
    wins: (s.wins as number | null) ?? 0,
    top5s: (s.top5s as number | null) ?? 0,
    pointsBehind: (s.points_behind_leader as number | null) ?? null,
    driverName: driverNameMap[s.driver_id as string] ?? 'Unknown',
    carNumber: carByDriverId[s.driver_id as string]?.number ?? null,
    carColor: carByDriverId[s.driver_id as string]?.color ?? null,
  }))

  const todayEvent = todayEventResult.data as { id: string; name: string; status: string } | null
  const isNewTrack = driverCount === 0 && raceNightCount === 0 && upcomingEvents.length === 0
  const greeting = getGreeting()
  const dateStr = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
  const nextEvent = upcomingEvents[0]

  const EVENT_TYPE_LABEL: Record<string, string> = {
    points_race: 'Points Race',
    test_and_tune: 'Test & Tune',
    practice_session: 'Practice',
    special_event: 'Special Event',
  }

  return (
    <div className="p-6 md:p-8 max-w-5xl space-y-6">

      {/* Welcome header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">{dateStr}</p>
          <h1 className="text-2xl font-black text-white tracking-tight">
            {greeting}, {tenantName}
          </h1>
        </div>
        <a
          href="/race-night"
          className="hidden sm:flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-black text-white transition-all hover:brightness-110 flex-shrink-0"
          style={{ background: 'linear-gradient(135deg, #22C55E 0%, #b82d24 100%)' }}
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 010 1.972l-11.54 6.347a1.125 1.125 0 01-1.667-.986V5.653z" />
          </svg>
          Race Night
        </a>
      </div>

      {/* Race Tonight Banner */}
      {todayEvent && (
        <div className="rounded-2xl px-6 py-4 border border-green-900/50 flex items-center justify-between gap-4"
          style={{ background: 'linear-gradient(135deg, rgba(34,197,94,0.12) 0%, rgba(34,197,94,0.04) 100%)' }}>
          <div className="flex items-center gap-3">
            <span className="w-3 h-3 rounded-full bg-green-400 animate-pulse flex-shrink-0" />
            <div>
              <p className="text-base font-black text-white">
                {todayEvent.status === 'in_progress' ? '🏁 Race Night In Progress' : '🏁 Race Night Tonight'}
              </p>
              <p className="text-sm text-green-300/70">{todayEvent.name}</p>
            </div>
          </div>
          <a
            href={`/race-night/${todayEvent.id}`}
            className="flex items-center gap-2 bg-green-500 hover:bg-green-400 text-black font-black px-5 py-2.5 rounded-xl text-sm transition-colors flex-shrink-0"
          >
            {todayEvent.status === 'in_progress' ? 'Continue →' : 'Start →'}
          </a>
        </div>
      )}

      {/* Next race countdown (when not tonight) */}
      {!todayEvent && nextEvent && daysUntil(nextEvent.event_date) <= 7 && daysUntil(nextEvent.event_date) > 0 && (
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl px-5 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-lg">🗓️</span>
            <div>
              <p className="text-sm font-bold text-white">{nextEvent.name}</p>
              <p className="text-xs text-zinc-500">
                {daysUntil(nextEvent.event_date) === 1
                  ? 'Tomorrow'
                  : `In ${daysUntil(nextEvent.event_date)} days`}
              </p>
            </div>
          </div>
          <a
            href={`/race-night/${nextEvent.id}`}
            className="text-xs font-bold text-[#22C55E] hover:text-white transition-colors"
          >
            Set up →
          </a>
        </div>
      )}

      {isNewTrack ? (
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-8">
          <h2 className="text-xl font-black text-white mb-2">Welcome to Turn4, {tenantName}!</h2>
          <p className="text-zinc-400 text-sm mb-8">Let&apos;s get your first race night set up. Here&apos;s where to start:</p>
          <div className="grid gap-3 max-w-md">
            <a href="/events/new" className="flex items-center gap-4 rounded-xl px-5 py-4 transition-opacity hover:opacity-90" style={{ background: '#22C55E' }}>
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
                <p className="text-zinc-400 text-xs">Logo, colors, social links</p>
              </div>
            </a>
          </div>
        </div>
      ) : (
        <>
          {/* Stats */}
          <DashboardStats
            driverCount={driverCount}
            raceNightCount={raceNightCount}
            totalPurse={totalPurse}
            avgAttendance={avgAttendance}
          />

          {/* Quick Actions */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
            {[
              { href: '/dashboard/drivers', icon: '🪖', label: 'Add Driver' },
              { href: '/events/new', icon: '📅', label: 'New Event' },
              { href: '/points', icon: '🏆', label: 'Standings' },
              { href: '/financials', icon: '💰', label: 'Financials' },
              { href: '/settings', icon: '⚙️', label: 'Settings' },
              { href: '/race-night', icon: '🏁', label: 'Race Night' },
            ].map((action) => (
              <a
                key={action.href}
                href={action.href}
                className="flex flex-col items-center gap-2 bg-zinc-900/50 border border-white/[0.06] hover:border-white/[0.12] hover:bg-zinc-800/60 transition-all rounded-2xl py-4 px-2 text-center group"
              >
                <span className="text-xl group-hover:scale-110 transition-transform">{action.icon}</span>
                <span className="text-[11px] font-semibold text-zinc-500 group-hover:text-zinc-300 transition-colors leading-tight">{action.label}</span>
              </a>
            ))}
          </div>

          {/* Main grid */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Upcoming events */}
            <div className="lg:col-span-3 bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between">
                <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Upcoming Events</h2>
                <a href="/events" className="text-xs font-semibold text-[#22C55E] hover:text-red-400 transition-colors">
                  All events →
                </a>
              </div>
              {upcomingEvents.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <p className="text-zinc-600 text-sm">No upcoming events scheduled.</p>
                  <a href="/events/new" className="text-xs text-[#22C55E] hover:text-red-400 mt-2 inline-block transition-colors">
                    Schedule a race night →
                  </a>
                </div>
              ) : (
                <div className="divide-y divide-white/[0.04]">
                  {upcomingEvents.map((event) => {
                    const d = new Date(`${event.event_date}T12:00:00`)
                    const days = daysUntil(event.event_date)
                    const isLive = event.status === 'in_progress'
                    const isTonight = days === 0
                    return (
                      <a
                        key={event.id}
                        href={`/events/${event.id}`}
                        className="flex items-center gap-4 px-6 py-4 hover:bg-white/[0.02] transition-colors group"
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
                            {EVENT_TYPE_LABEL[event.event_type] ?? event.event_type.replace(/_/g, ' ')}
                          </p>
                        </div>
                        {isLive ? (
                          <span className="flex items-center gap-1.5 text-xs font-bold text-yellow-400 bg-yellow-950/60 border border-yellow-900/50 px-2 py-0.5 rounded flex-shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-pulse" />
                            LIVE
                          </span>
                        ) : isTonight ? (
                          <span className="text-xs font-bold text-green-400 bg-green-950/60 border border-green-900/40 px-2 py-0.5 rounded flex-shrink-0">Tonight</span>
                        ) : days > 0 ? (
                          <span className="text-xs text-zinc-600 flex-shrink-0">{days}d</span>
                        ) : null}
                      </a>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Points leaders */}
            <div className="lg:col-span-2 bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between">
                <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Points Leaders</h2>
                <a href="/points" className="text-xs font-semibold text-[#22C55E] hover:text-red-400 transition-colors">
                  Full →
                </a>
              </div>
              {standings.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <p className="text-zinc-600 text-sm">No standings yet.</p>
                </div>
              ) : (
                <div className="divide-y divide-white/[0.03]">
                  {standings.map((s, i) => (
                    <div key={s.driverId} className={`flex items-center gap-3 px-5 py-3 ${i === 0 ? 'bg-yellow-950/20' : ''}`}>
                      <span className={`text-sm font-black w-5 text-center flex-shrink-0 ${i === 0 ? 'text-yellow-400' : 'text-zinc-600'}`}>
                        {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : s.position}
                      </span>
                      {s.carNumber && (
                        <span
                          className="inline-flex items-center justify-center min-w-[2rem] px-1.5 py-0.5 rounded text-xs font-black border flex-shrink-0"
                          style={{ color: s.carColor ?? '#22C55E', borderColor: `${s.carColor ?? '#22C55E'}40`, background: `${s.carColor ?? '#22C55E'}12` }}
                        >
                          {s.carNumber}
                        </span>
                      )}
                      <span className="flex-1 text-sm font-semibold text-white truncate min-w-0">{s.driverName}</span>
                      <span className="text-sm font-black text-white tabular-nums flex-shrink-0">{s.pointsTotal}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent Results */}
          {recentEvents.length > 0 && (
            <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between">
                <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Recent Results</h2>
                <a href="/events" className="text-xs font-semibold text-[#22C55E] hover:text-red-400 transition-colors">
                  All events →
                </a>
              </div>
              <div className="divide-y divide-white/[0.04]">
                {recentEvents.map((event) => (
                  <a
                    key={event.id}
                    href={`/events/${event.id}`}
                    className="flex items-center justify-between gap-4 px-6 py-4 hover:bg-white/[0.02] transition-colors group"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{event.name}</p>
                      <p className="text-xs text-zinc-600 mt-0.5">{formatDateShort(event.event_date)}</p>
                    </div>
                    {event.winner && (
                      <div className="text-right flex-shrink-0">
                        <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Feature Winner</p>
                        <p className="text-sm font-semibold text-yellow-400">{event.winner}</p>
                      </div>
                    )}
                    <svg className="w-4 h-4 text-zinc-700 group-hover:text-zinc-400 transition-colors flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                    </svg>
                  </a>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
