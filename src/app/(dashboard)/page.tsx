import { createAdminClient } from '@/lib/supabase/server'
import { formatCurrency, formatDateShort } from '@/lib/utils'
import { THE_HANDLE_TENANT_ID } from '@/lib/constants/tenant'
import Link from 'next/link'

type EventRow = {
  id: string
  name: string
  event_date: string
  event_type: string
  status: string
}

type EventWithFinancials = EventRow & {
  event_financials: { total_entries: number; total_purse: number; net_revenue: number }[] | null
}

type EventWithEntries = EventRow & {
  entries: { id: string }[]
}

type StandingRow = {
  id: string
  points: number
  wins: number
  starts: number
  drivers: { first_name: string; last_name: string } | null
}

type ProgramWithStandings = {
  id: string
  name: string
  classes: { name: string }[] | null
  points_standings: StandingRow[]
}

type FinancialsRow = {
  total_entries: number
  total_purse: number
  net_revenue: number
}

const EVENT_TYPE_LABEL: Record<string, string> = {
  points_race: 'Points Race',
  test_and_tune: 'Test & Tune',
  practice_session: 'Practice',
  special_event: 'Special Event',
  endurance: 'Endurance',
}

export default async function DashboardPage() {
  const supabase = createAdminClient()

  const currentYear = new Date().getFullYear()
  const yearStart = `${currentYear}-01-01T00:00:00`
  const today = new Date().toISOString()

  const [
    driversResult,
    eventsThisSeasonResult,
    financialsResult,
    upcomingResult,
    recentResult,
    seriesResult,
  ] = await Promise.all([
    supabase.from('drivers').select('*', { count: 'exact', head: true }).eq('is_active', true),
    supabase.from('events').select('*', { count: 'exact', head: true })
      .eq('tenant_id', THE_HANDLE_TENANT_ID)
      .gte('event_date', yearStart)
      .eq('status', 'completed'),
    supabase.from('event_financials').select('total_entries, total_purse, net_revenue').eq('tenant_id', THE_HANDLE_TENANT_ID),
    supabase.from('events')
      .select('id, name, event_date, event_type, status, entries(id)')
      .eq('tenant_id', THE_HANDLE_TENANT_ID)
      .gte('event_date', today)
      .order('event_date', { ascending: true })
      .limit(3),
    supabase.from('events')
      .select('id, name, event_date, event_type, status, event_financials(total_entries, total_purse, net_revenue)')
      .eq('tenant_id', THE_HANDLE_TENANT_ID)
      .eq('status', 'completed')
      .order('event_date', { ascending: false })
      .limit(3),
    supabase.from('series')
      .select('points_programs(id, name, classes(name), points_standings(id, points, wins, starts, drivers(first_name, last_name)))')
      .eq('tenant_id', THE_HANDLE_TENANT_ID)
      .eq('is_active', true)
      .order('year', { ascending: false })
      .limit(1),
  ])

  const driverCount = driversResult.count ?? 0
  const eventsThisSeason = eventsThisSeasonResult.count ?? 0
  // @ts-ignore — Supabase join typing
  const financials = (financialsResult.data as FinancialsRow[] | null) ?? []
  const totalPurse = financials.reduce((s, f) => s + Number(f.total_purse ?? 0), 0)
  const totalEntries = financials.reduce((s, f) => s + Number(f.total_entries ?? 0), 0)

  // @ts-ignore — Supabase join typing
  const upcomingEvents = (upcomingResult.data as EventWithEntries[] | null) ?? []
  // @ts-ignore — Supabase join typing
  const recentEvents = (recentResult.data as EventWithFinancials[] | null) ?? []

  const programs: ProgramWithStandings[] = []
  // @ts-ignore — nested join typing
  const seriesData = seriesResult.data ?? []
  for (const s of seriesData) {
    for (const p of (s.points_programs ?? [])) {
      programs.push(p as unknown as ProgramWithStandings)
    }
  }

  const now = new Date()
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const isSaturday = now.getDay() === 6
  const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

  return (
    <div className="p-8 space-y-7 max-w-[1400px]">

      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">{dateStr}</p>
          <h1 className="text-3xl font-black text-white tracking-tight">
            {isSaturday ? 'Race night.' : `${greeting}.`}
          </h1>
          <p className="text-zinc-500 text-sm mt-1">
            {isSaturday
              ? "Pill draw time. Let's run a clean race night."
              : 'Welcome to Turn4 — Built for Dirt Oval Kart Racing.'}
          </p>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard
          label="Drivers"
          value={driverCount.toString()}
          sub="registered"
          color="default"
          icon="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"
        />
        <StatCard
          label="Race Nights"
          value={eventsThisSeason.toString()}
          sub={`${currentYear} season`}
          color="default"
          icon="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5"
        />
        <StatCard
          label="Purse Paid"
          value={formatCurrency(totalPurse)}
          sub="all time"
          color="green"
          icon="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941"
        />
        <StatCard
          label="Entries"
          value={totalEntries.toString()}
          sub="all time"
          color="default"
          icon="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z"
        />
      </div>

      {/* Race Night CTA */}
      <Link
        href="/race-night"
        className="flex items-center justify-between w-full rounded-2xl px-8 py-6 transition-all hover:brightness-110 group"
        style={{
          background: 'linear-gradient(135deg, #E03A2F 0%, #b82d24 100%)',
          boxShadow: '0 8px 32px rgba(224, 58, 47, 0.35)',
        }}
      >
        <div className="flex items-center gap-5">
          <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center flex-shrink-0">
            <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 010 1.972l-11.54 6.347a1.125 1.125 0 01-1.667-.986V5.653z" />
            </svg>
          </div>
          <div>
            <div className="text-white font-black text-xl tracking-tight">Start Race Night</div>
            <div className="text-red-200/70 text-sm mt-0.5">
              Hot laps · Heat races · B-main · Feature
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-white/70 group-hover:text-white group-hover:gap-3 transition-all">
          <span className="text-sm font-bold uppercase tracking-wide">Go Live</span>
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
          </svg>
        </div>
      </Link>

      {/* Two-column: Upcoming + Points */}
      <div className="grid grid-cols-5 gap-6">

        {/* Upcoming events — 3 col */}
        <div className="col-span-3 bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between">
            <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Upcoming Events</h2>
            <Link href="/events" className="text-xs font-semibold text-[#E03A2F] hover:text-red-400 transition-colors">
              All events →
            </Link>
          </div>

          {upcomingEvents.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-zinc-600 text-sm">No events scheduled.</p>
              <Link href="/events/new" className="text-xs text-[#E03A2F] hover:text-red-400 mt-2 inline-block">
                Schedule a race night →
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.04]">
              {upcomingEvents.map((event) => {
                const d = new Date(event.event_date)
                const entryCount = event.entries?.length ?? 0
                const isLive = event.status === 'in_progress'
                return (
                  <Link
                    key={event.id}
                    href={`/events/${event.id}`}
                    className="flex items-center gap-5 px-6 py-4 hover:bg-white/[0.02] transition-colors"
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
                        {entryCount > 0 && (
                          <span className="ml-2 text-zinc-500">· {entryCount} {entryCount === 1 ? 'entry' : 'entries'}</span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-xs font-medium text-zinc-500 bg-zinc-800/80 px-2 py-0.5 rounded">
                        {EVENT_TYPE_LABEL[event.event_type] ?? event.event_type.replace(/_/g, ' ')}
                      </span>
                      {isLive ? (
                        <span className="flex items-center gap-1.5 text-xs font-bold text-yellow-400 bg-yellow-950/60 border border-yellow-900/50 px-2 py-0.5 rounded">
                          <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-pulse" />
                          LIVE
                        </span>
                      ) : event.status === 'open' ? (
                        <span className="text-xs font-medium text-green-400 bg-green-950/60 border border-green-900/40 px-2 py-0.5 rounded">
                          Open
                        </span>
                      ) : null}
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </div>

        {/* Points standings — 2 col */}
        <div className="col-span-2 bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between">
            <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Points Leaders</h2>
            <Link href="/points" className="text-xs font-semibold text-[#E03A2F] hover:text-red-400 transition-colors">
              Full standings →
            </Link>
          </div>

          {programs.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-zinc-600 text-sm">No points programs active.</p>
              <Link href="/points" className="text-xs text-[#E03A2F] hover:text-red-400 mt-2 inline-block">
                Set up a season →
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.04]">
              {programs.map((program) => {
                const leader = [...(program.points_standings ?? [])]
                  .sort((a, b) => b.points - a.points)[0]
                if (!leader) return null
                return (
                  <div key={program.id} className="px-6 py-3.5">
                    <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mb-2">
                      {program.classes?.[0]?.name ?? program.name}
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-full bg-yellow-500/10 border border-yellow-700/30 flex items-center justify-center flex-shrink-0">
                        <span className="text-[10px] font-black text-yellow-400">1</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {leader.drivers
                            ? `${leader.drivers.first_name} ${leader.drivers.last_name}`
                            : 'Unknown'}
                        </p>
                        <p className="text-xs text-zinc-600">{leader.wins ?? 0}W · {leader.starts ?? 0} starts</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-base font-black text-white tabular-nums">{leader.points}</p>
                        <p className="text-[10px] text-zinc-600 uppercase tracking-wider">pts</p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Results + Season Summary */}
      <div className="grid grid-cols-5 gap-6">

        {/* Recent results — 3 col */}
        <div className="col-span-3 bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between">
            <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Recent Results</h2>
            <Link href="/events" className="text-xs font-semibold text-[#E03A2F] hover:text-red-400 transition-colors">
              All events →
            </Link>
          </div>

          {recentEvents.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-zinc-600 text-sm">No completed events yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.04]">
              {recentEvents.map((event) => {
                const fin = event.event_financials?.[0]
                return (
                  <Link
                    key={event.id}
                    href={`/events/${event.id}`}
                    className="flex items-center justify-between px-6 py-4 hover:bg-white/[0.02] transition-colors group"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">{event.name}</p>
                      <p className="text-xs text-zinc-600 mt-0.5">
                        {formatDateShort(event.event_date)}
                        {fin?.total_entries ? ` · ${fin.total_entries} entries` : ''}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      {fin?.total_purse ? (
                        <p className="text-sm font-bold text-green-400">{formatCurrency(Number(fin.total_purse))}</p>
                      ) : null}
                      <p className="text-xs text-zinc-600 mt-0.5">purse</p>
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </div>

        {/* Season at a glance — 2 col */}
        <div className="col-span-2 bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-white/[0.06]">
            <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
              {currentYear} Season
            </h2>
          </div>
          <div className="p-6 grid grid-cols-2 gap-5">
            <SeasonStat label="Race Nights" value={eventsThisSeason.toString()} />
            <SeasonStat label="Total Entries" value={totalEntries.toString()} />
            <SeasonStat label="Purse Paid" value={formatCurrency(totalPurse)} />
            <SeasonStat
              label="Net Revenue"
              value={formatCurrency(financials.reduce((s, f) => s + Number(f.net_revenue ?? 0), 0))}
            />
          </div>
        </div>
      </div>

    </div>
  )
}

function StatCard({
  label,
  value,
  sub,
  color,
  icon,
}: {
  label: string
  value: string
  sub: string
  color: 'green' | 'default'
  icon: string
}) {
  const isGreen = color === 'green'
  return (
    <div className={`rounded-2xl border ${isGreen ? 'border-green-900/30 bg-green-950/10' : 'border-white/[0.06] bg-zinc-900/50'} p-6 relative overflow-hidden`}>
      <svg
        className={`absolute right-3 top-3 w-14 h-14 opacity-[0.08] ${isGreen ? 'text-green-400' : 'text-zinc-400'}`}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
      </svg>
      <div className="relative">
        <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mb-3">{label}</p>
        <p className={`text-4xl font-black leading-none ${isGreen ? 'text-green-400' : 'text-white'}`}>{value}</p>
        <p className="text-xs text-zinc-600 mt-2">{sub}</p>
      </div>
    </div>
  )
}

function SeasonStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mb-1">{label}</p>
      <p className="text-lg font-black text-white">{value}</p>
    </div>
  )
}
