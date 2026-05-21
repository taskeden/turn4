import { createAdminClient } from '@/lib/supabase/server'
import { THE_HANDLE_TENANT_ID } from '@/lib/constants/tenant'
import { formatDateShort, formatCurrency } from '@/lib/utils'
import { DashboardStats } from './home-stats'
import { StartRaceNightButton } from './home-start-button'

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
  id: string
  position: number
  points: number
  wins: number
  starts: number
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
          <a href="/events/new" className="text-xs text-[#E03A2F] hover:text-red-400 mt-2 inline-block transition-colors">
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
        <a href="/events" className="text-xs font-semibold text-[#E03A2F] hover:text-red-400 transition-colors">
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
        <a href="/events" className="text-xs font-semibold text-[#E03A2F] hover:text-red-400 transition-colors">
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

function PointsLeaders({ standings }: { standings: StandingRow[] }) {
  if (standings.length === 0) {
    return (
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.06]">
          <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Points Leaders</h2>
        </div>
        <div className="px-6 py-12 text-center">
          <p className="text-zinc-600 text-sm">No points standings yet.</p>
          <a href="/points" className="text-xs text-[#E03A2F] hover:text-red-400 mt-2 inline-block transition-colors">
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
        <a href="/points" className="text-xs font-semibold text-[#E03A2F] hover:text-red-400 transition-colors">
          Full standings →
        </a>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-white/[0.04]">
            <th className="text-left px-6 py-2.5 text-xs font-medium text-zinc-600 uppercase tracking-wider w-12">Pos</th>
            <th className="text-left px-6 py-2.5 text-xs font-medium text-zinc-600 uppercase tracking-wider">Driver</th>
            <th className="text-right px-6 py-2.5 text-xs font-medium text-zinc-600 uppercase tracking-wider">Pts</th>
            <th className="text-right px-6 py-2.5 text-xs font-medium text-zinc-600 uppercase tracking-wider">Wins</th>
            <th className="text-right px-6 py-2.5 text-xs font-medium text-zinc-600 uppercase tracking-wider">Starts</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.03]">
          {standings.map((s, i) => (
            <tr key={s.id} className={i === 0 ? 'bg-yellow-950/20' : ''}>
              <td className="px-6 py-3 text-zinc-400 font-medium">{s.position}</td>
              <td className="px-6 py-3">
                <span className="font-semibold text-white">{s.driverName}</span>
                {s.carNumber && (
                  <span className="ml-2 text-xs text-zinc-600 font-mono">#{s.carNumber}</span>
                )}
              </td>
              <td className="px-6 py-3 text-right font-black text-white">{s.points}</td>
              <td className="px-6 py-3 text-right text-zinc-400">{s.wins}</td>
              <td className="px-6 py-3 text-right text-zinc-400">{s.starts}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function DashboardPage() {
  const supabase = createAdminClient()
  const today = new Date().toISOString()

  const [
    driverCountResult,
    raceNightCountResult,
    financialsResult,
    upcomingResult,
    recentEventsResult,
    standingsResult,
  ] = await Promise.all([
    // 1. Driver count — unique drivers who have been at The Handle
    supabase
      .from('driver_track_history')
      .select('*', { count: 'exact', head: true })
      .eq('tenant_id', THE_HANDLE_TENANT_ID),

    // 2. Completed race nights this season
    supabase
      .from('events')
      .select('*', { count: 'exact', head: true })
      .eq('tenant_id', THE_HANDLE_TENANT_ID)
      .eq('status', 'complete')
      .gte('start_date', '2026-01-01'),

    // 3. Purse paid out across all events
    supabase
      .from('event_financials')
      .select('purse_paid_out')
      .eq('tenant_id', THE_HANDLE_TENANT_ID),

    // 4. Next 3 upcoming events open for registration or published
    supabase
      .from('events')
      .select('id, name, start_date, status, event_type')
      .eq('tenant_id', THE_HANDLE_TENANT_ID)
      .gte('start_date', today)
      .in('status', ['published', 'registration_open'])
      .order('start_date', { ascending: true })
      .limit(3),

    // 5. Last 3 completed events
    supabase
      .from('events')
      .select('id, name, start_date')
      .eq('tenant_id', THE_HANDLE_TENANT_ID)
      .eq('status', 'complete')
      .order('start_date', { ascending: false })
      .limit(3),

    // 6. Top 5 points standings with driver and car
    supabase
      .from('points_standings')
      .select('id, position, points, wins, starts, drivers(first_name, last_name, cars(number))')
      .eq('tenant_id', THE_HANDLE_TENANT_ID)
      .order('position', { ascending: true })
      .limit(5),
  ])

  if (driverCountResult.error) {
    console.error('[dashboard] driver_track_history:', driverCountResult.error.message)
  }
  if (raceNightCountResult.error) {
    console.error('[dashboard] completed events count:', raceNightCountResult.error.message)
  }
  if (financialsResult.error) {
    console.error('[dashboard] event_financials:', financialsResult.error.message)
  }
  if (upcomingResult.error) {
    console.error('[dashboard] upcoming events:', upcomingResult.error.message)
  }
  if (recentEventsResult.error) {
    console.error('[dashboard] recent events:', recentEventsResult.error.message)
  }
  if (standingsResult.error) {
    console.error('[dashboard] points_standings:', standingsResult.error.message)
  }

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
    start_date: e.start_date as string,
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
      .eq('tenant_id', THE_HANDLE_TENANT_ID)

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
    start_date: e.start_date as string,
    winner: winnerByEventId[e.id as string] ?? null,
  }))

  // ── Points standings ─────────────────────────────────────────────────────────

  const standings: StandingRow[] = (standingsResult.data ?? []).map((s, i) => {
    type DriverWithCars = {
      first_name: string
      last_name: string
      cars: { number: string }[] | null
    }
    const driversRaw = s.drivers as DriverWithCars | DriverWithCars[] | null
    const driver = Array.isArray(driversRaw) ? (driversRaw[0] ?? null) : driversRaw
    const cars = Array.isArray(driver?.cars) ? driver!.cars : []

    return {
      id: s.id as string,
      position: (s.position as number | null) ?? i + 1,
      points: (s.points as number | null) ?? 0,
      wins: (s.wins as number | null) ?? 0,
      starts: (s.starts as number | null) ?? 0,
      driverName: driver ? `${driver.first_name} ${driver.last_name}` : 'Unknown',
      carNumber: cars[0]?.number ?? null,
    }
  })

  // ── Render ───────────────────────────────────────────────────────────────────

  const now = new Date()
  const dateStr = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div className="p-8 max-w-5xl space-y-8">
      <div>
        <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">{dateStr}</p>
        <h1 className="text-3xl font-black text-white tracking-tight">
          {now.getDay() === 6 ? 'Race night.' : 'Dashboard'}
        </h1>
        <p className="text-zinc-500 text-sm mt-1">YardKartz — The Handle</p>
      </div>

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
    </div>
  )
}
