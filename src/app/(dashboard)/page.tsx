import { createClient } from '@/lib/supabase/server'
import { formatDateShort } from '@/lib/utils'
import Link from 'next/link'

type KartRow = { status: string }
type EventRow = {
  id: string
  name: string
  event_date: string
  event_type: string
  status: string
}
type StandingRow = {
  id: string
  points: number
  wins: number
  starts: number
  drivers: { first_name: string; last_name: string } | null
}

const EVENT_TYPE_SHORT: Record<string, string> = {
  arrive_and_drive: 'A&D',
  rental_session: 'Rental',
  practice_session: 'Practice',
  kart_league: 'League',
  junior_program: 'Junior',
  points_race: 'Points',
  endurance: 'Enduro',
  special_event: 'Special',
}

export default async function DashboardPage() {
  const supabase = await createClient()

  const today = new Date().toISOString()

  const [kartsResult, upcomingResult, recentResult, standingsResult] = await Promise.all([
    supabase.from('rental_karts').select('status'),
    supabase
      .from('events')
      .select('id, name, event_date, event_type, status')
      .gte('event_date', today)
      .order('event_date', { ascending: true })
      .limit(6),
    supabase
      .from('events')
      .select('id, name, event_date, event_type, status')
      .eq('status', 'completed')
      .order('event_date', { ascending: false })
      .limit(5),
    supabase
      .from('points_standings')
      .select('id, points, wins, starts, drivers(first_name, last_name)')
      .order('points', { ascending: false })
      .limit(5),
  ])

  const karts = (kartsResult.data as KartRow[] | null) ?? []
  const upcomingEvents = (upcomingResult.data as EventRow[] | null) ?? []
  const recentEvents = (recentResult.data as EventRow[] | null) ?? []
  // @ts-ignore — Supabase join typing
  const standings = (standingsResult.data as StandingRow[] | null) ?? []

  const available = karts.filter(k => k.status === 'available').length
  const inUse = karts.filter(k => k.status === 'in_use').length
  const maintenance = karts.filter(k => k.status === 'maintenance').length
  const total = karts.length

  const now = new Date()
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

  return (
    <div className="p-8 space-y-7 max-w-[1400px]">

      {/* Page header */}
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold text-zinc-600 uppercase tracking-widest mb-1">{dateStr}</p>
          <h1 className="text-3xl font-black text-white tracking-tight">{greeting}.</h1>
          <p className="text-zinc-500 text-sm mt-1">Here&apos;s your race brief.</p>
        </div>
      </div>

      {/* Fleet stat cards */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard
          label="Available"
          value={available}
          color="green"
          icon="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
        <StatCard
          label="On Track"
          value={inUse}
          color="yellow"
          icon="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"
        />
        <StatCard
          label="In Shop"
          value={maintenance}
          color="red"
          icon="M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75l1.5-1.5L7.5 4.5v1.409l4.26 4.26m-1.745 1.437l1.745-1.437m6.615 8.206L15.75 15.75M4.867 19.125h.008v.008h-.008v-.008z"
        />
        <StatCard
          label="Fleet Size"
          value={total}
          color="default"
          icon="M3 3v1.5M3 21v-6m0 0l2.77-.693a9 9 0 016.208.682l.108.054a9 9 0 006.086.71l3.114-.732a48.524 48.524 0 01-.005-10.499l-3.11.732a9 9 0 01-6.085-.711l-.108-.054a9 9 0 00-6.208-.682L3 4.5M3 15V4.5"
        />
      </div>

      {/* Race Night CTA */}
      <Link
        href="/events/new"
        className="flex items-center justify-between w-full rounded-2xl px-8 py-6 transition-all hover:brightness-110 group"
        style={{
          background: 'linear-gradient(135deg, #E03A2F 0%, #b82d24 100%)',
          boxShadow: '0 8px 32px rgba(224, 58, 47, 0.35)',
        }}
      >
        <div className="flex items-center gap-5">
          <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center flex-shrink-0">
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v1.5M3 21v-6m0 0l2.77-.693a9 9 0 016.208.682l.108.054a9 9 0 006.086.71l3.114-.732a48.524 48.524 0 01-.005-10.499l-3.11.732a9 9 0 01-6.085-.711l-.108-.054a9 9 0 00-6.208-.682L3 4.5M3 15V4.5" />
            </svg>
          </div>
          <div>
            <div className="text-white font-black text-xl tracking-tight">Start Race Night</div>
            <div className="text-red-200/70 text-sm mt-0.5">Launch a live scoring session — karts on track in minutes</div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-white/70 group-hover:text-white group-hover:gap-3 transition-all">
          <span className="text-sm font-bold uppercase tracking-wide">Go Live</span>
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
          </svg>
        </div>
      </Link>

      {/* Two-column: Upcoming + Leaderboard */}
      <div className="grid grid-cols-5 gap-6">

        {/* Upcoming sessions — 3/5 */}
        <div className="col-span-3 bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">Upcoming Sessions</h2>
            <Link href="/events" className="text-xs font-semibold text-[#E03A2F] hover:text-red-400 transition-colors">
              All events →
            </Link>
          </div>

          {upcomingEvents.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-zinc-600 text-sm">No sessions scheduled.</p>
              <Link href="/events/new" className="text-xs text-[#E03A2F] hover:text-red-400 mt-2 inline-block">
                Create one →
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.04]">
              {upcomingEvents.map((event) => {
                const d = new Date(event.event_date)
                const month = d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()
                const day = d.getDate()
                const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
                const isLive = event.status === 'in_progress'

                return (
                  <Link
                    key={event.id}
                    href={`/events/${event.id}`}
                    className="flex items-center gap-5 px-6 py-4 hover:bg-white/[0.02] transition-colors"
                  >
                    {/* Date block */}
                    <div className="text-center w-9 flex-shrink-0">
                      <div className="text-[9px] font-bold text-zinc-600 tracking-wider">{month}</div>
                      <div className="text-2xl font-black text-white leading-tight">{day}</div>
                    </div>

                    <div className="w-px h-10 bg-zinc-800 flex-shrink-0" />

                    {/* Event info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{event.name}</p>
                      <p className="text-xs text-zinc-600 mt-0.5">{time}</p>
                    </div>

                    {/* Badges */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-xs font-medium text-zinc-500 bg-zinc-800/80 px-2 py-0.5 rounded">
                        {EVENT_TYPE_SHORT[event.event_type] ?? event.event_type}
                      </span>
                      {isLive ? (
                        <span className="flex items-center gap-1.5 text-xs font-bold text-yellow-400 bg-yellow-950/60 border border-yellow-900/50 px-2 py-0.5 rounded">
                          <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-pulse" />
                          LIVE
                        </span>
                      ) : (
                        <span className={`text-xs font-medium px-2 py-0.5 rounded ${
                          event.status === 'open'
                            ? 'bg-green-950/60 text-green-400 border border-green-900/40'
                            : 'bg-zinc-800 text-zinc-500'
                        }`}>
                          {event.status}
                        </span>
                      )}
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </div>

        {/* Points leaderboard — 2/5 */}
        <div className="col-span-2 bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">Points Leaders</h2>
            <Link href="/points" className="text-xs font-semibold text-[#E03A2F] hover:text-red-400 transition-colors">
              Full standings →
            </Link>
          </div>

          {standings.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-zinc-600 text-sm">No standings yet.</p>
              <Link href="/points" className="text-xs text-[#E03A2F] hover:text-red-400 mt-2 inline-block">
                Set up a series →
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.04]">
              {standings.map((standing, i) => {
                const podiumStyles = [
                  { bg: 'bg-yellow-500/10', text: 'text-yellow-400', border: 'border-yellow-700/30' },
                  { bg: 'bg-zinc-500/10', text: 'text-zinc-400', border: 'border-zinc-600/30' },
                  { bg: 'bg-amber-800/10', text: 'text-amber-600', border: 'border-amber-800/30' },
                ]
                const style = podiumStyles[i] ?? { bg: 'bg-zinc-800/50', text: 'text-zinc-600', border: 'border-transparent' }

                return (
                  <div key={standing.id} className="flex items-center gap-4 px-6 py-4">
                    <div
                      className={`w-7 h-7 rounded-full border flex items-center justify-center text-xs font-black flex-shrink-0 ${style.bg} ${style.text} ${style.border}`}
                    >
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-white truncate">
                        {standing.drivers
                          ? `${standing.drivers.first_name} ${standing.drivers.last_name}`
                          : 'Unknown Driver'}
                      </p>
                      <p className="text-xs text-zinc-600 mt-0.5">
                        {standing.wins ?? 0}W · {standing.starts ?? 0} starts
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-base font-black text-white tabular-nums">{standing.points}</p>
                      <p className="text-[10px] text-zinc-600 uppercase tracking-wider">pts</p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Results */}
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider">Recent Results</h2>
          <Link href="/events" className="text-xs font-semibold text-[#E03A2F] hover:text-red-400 transition-colors">
            All events →
          </Link>
        </div>

        {recentEvents.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-zinc-600 text-sm">No completed events yet. Results appear here after events finish.</p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.04]">
            {recentEvents.map((event) => (
              <Link
                key={event.id}
                href={`/events/${event.id}`}
                className="flex items-center justify-between px-6 py-4 hover:bg-white/[0.02] transition-colors group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-2 h-2 rounded-full bg-zinc-700 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-white group-hover:text-zinc-100 transition-colors">
                      {event.name}
                    </p>
                    <p className="text-xs text-zinc-600 mt-0.5">
                      {formatDateShort(event.event_date)}
                      <span className="mx-1.5">·</span>
                      {event.event_type.replace(/_/g, ' ')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold bg-zinc-800 text-zinc-500 px-2.5 py-1 rounded uppercase tracking-wide">
                    Completed
                  </span>
                  <svg className="w-4 h-4 text-zinc-700 group-hover:text-zinc-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                  </svg>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

    </div>
  )
}

function StatCard({
  label,
  value,
  color,
  icon,
}: {
  label: string
  value: number
  color: 'green' | 'yellow' | 'red' | 'default'
  icon: string
}) {
  const palette = {
    green: {
      number: 'text-green-400',
      border: 'border-green-900/30',
      bg: 'bg-green-950/10',
      icon: 'text-green-800',
      dot: 'bg-green-400',
    },
    yellow: {
      number: 'text-yellow-400',
      border: 'border-yellow-900/30',
      bg: 'bg-yellow-950/10',
      icon: 'text-yellow-800',
      dot: 'bg-yellow-400',
    },
    red: {
      number: 'text-red-400',
      border: 'border-red-900/30',
      bg: 'bg-red-950/10',
      icon: 'text-red-900',
      dot: 'bg-red-400',
    },
    default: {
      number: 'text-white',
      border: 'border-white/[0.06]',
      bg: 'bg-zinc-900/50',
      icon: 'text-zinc-700',
      dot: 'bg-zinc-600',
    },
  }

  const p = palette[color]

  return (
    <div className={`rounded-2xl border ${p.border} ${p.bg} p-6 relative overflow-hidden`}>
      {/* Background icon */}
      <svg
        className={`absolute right-4 top-4 w-16 h-16 opacity-20 ${p.icon}`}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
      </svg>

      <div className="relative">
        <div className="flex items-center gap-2 mb-3">
          <div className={`w-1.5 h-1.5 rounded-full ${p.dot}`} />
          <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest">{label}</p>
        </div>
        <p className={`text-5xl font-black leading-none ${p.number}`}>{value}</p>
      </div>
    </div>
  )
}
