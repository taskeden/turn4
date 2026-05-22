import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'

export const revalidate = 30

export async function generateMetadata({
  params,
}: {
  params: Promise<{ trackSlug: string }>
}): Promise<Metadata> {
  const { trackSlug } = await params
  const supabase = await createClient()
  const { data: tenant } = await supabase
    .from('tenants')
    .select('name, city, state')
    .eq('slug', trackSlug)
    .single()

  return {
    title: tenant
      ? `${tenant.name}${tenant.city ? ` — ${tenant.city}, ${tenant.state}` : ''}`
      : 'Track — Turn4',
    description: `Live race results, standings, and schedule. Powered by Turn4.`,
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function msUntil(dateStr: string) {
  return new Date(dateStr).getTime() - Date.now()
}

function formatCountdown(ms: number) {
  if (ms <= 0) return null
  const days = Math.floor(ms / 86400000)
  const hours = Math.floor((ms % 86400000) / 3600000)
  if (days > 0) return `${days}d ${hours}h`
  const mins = Math.floor((ms % 3600000) / 60000)
  return `${hours}h ${mins}m`
}

function fmtDate(d: string) {
  return new Date(d + 'T12:00:00').toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
  })
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function PublicTrackPage({
  params,
}: {
  params: Promise<{ trackSlug: string }>
}) {
  const { trackSlug } = await params
  const supabase = await createClient()

  const { data: tenant } = await supabase
    .from('tenants')
    .select('*')
    .eq('slug', trackSlug)
    .eq('is_active', true)
    .single()

  if (!tenant) notFound()

  const now = new Date().toISOString()
  const yearStart = `${new Date().getFullYear()}-01-01`

  const [
    liveEventResult,
    upcomingResult,
    recentResult,
    classesResult,
    seriesResult,
  ] = await Promise.all([
    // Live event — if in_progress
    supabase.from('events')
      .select('id, name, event_date, status')
      .eq('tenant_id', tenant.id)
      .eq('status', 'in_progress')
      .maybeSingle(),
    // Next 3 upcoming
    supabase.from('events')
      .select('id, name, event_date, status, notes')
      .eq('tenant_id', tenant.id)
      .eq('is_public', true)
      .gte('event_date', now.slice(0, 10))
      .neq('status', 'in_progress')
      .neq('status', 'completed')
      .order('event_date', { ascending: true })
      .limit(3),
    // Recent completed results
    supabase.from('events')
      .select('id, name, event_date')
      .eq('tenant_id', tenant.id)
      .eq('status', 'completed')
      .gte('event_date', yearStart)
      .order('event_date', { ascending: false })
      .limit(5),
    // Active classes
    supabase.from('classes')
      .select('id, name, sort_order')
      .eq('tenant_id', tenant.id)
      .eq('status', 'active')
      .order('sort_order'),
    // Points series → programs → top 5 per class
    supabase.from('series')
      .select(`
        id, name, year,
        points_programs(
          id,
          classes(name, sort_order),
          points_standings(
            id, points, wins, starts, position,
            drivers(first_name, last_name)
          )
        )
      `)
      .eq('tenant_id', tenant.id)
      .eq('is_active', true)
      .order('year', { ascending: false })
      .limit(1),
  ])

  const liveEvent = liveEventResult.data
  const upcomingEvents = upcomingResult.data ?? []
  const recentEvents = recentResult.data ?? []
  const classes = classesResult.data ?? []

  // Car numbers for standings
  type RawStanding = { id: string; points: number; wins: number; starts: number; position: number | null; drivers: { first_name: string; last_name: string } | null }
  type RawProgram = { id: string; classes: { name: string; sort_order: number } | null; points_standings: RawStanding[] }
  const programs = ((seriesResult.data?.[0] as { points_programs?: RawProgram[] } | undefined)?.points_programs ?? []) as RawProgram[]

  // Get car numbers for all drivers in standings
  const allDriverIds = new Set<string>()
  for (const prog of programs) {
    for (const s of prog.points_standings ?? []) {
      if (s.drivers) {
        const d = s as unknown as { driver_id?: string }
        if (d.driver_id) allDriverIds.add(d.driver_id)
      }
    }
  }

  // Live race details if event is in_progress
  let liveRace: { class_name: string; type: string; lap: number; total: number; lineup: { pos: number; name: string; car: string | null }[] } | null = null
  if (liveEvent) {
    const { data: races } = await supabase
      .from('races')
      .select('id, race_type, race_status, scheduled_laps, laps_completed, event_classes(classes(name)), lineups(starting_position, car_number, drivers(first_name, last_name))')
      .eq('event_id', liveEvent.id)
      .eq('race_status', 'in_progress')
      .order('created_at', { ascending: false })
      .limit(1)

    const race = races?.[0]
    if (race) {
      const ec = race.event_classes as unknown as { classes: { name: string } | null } | null
      liveRace = {
        class_name: ec?.classes?.name ?? 'Unknown',
        type: race.race_type === 'feature' ? 'Feature' : race.race_type === 'heat' ? `Heat Race` : race.race_type,
        lap: race.laps_completed,
        total: race.scheduled_laps ?? 0,
        lineup: ((race.lineups ?? []) as unknown as { starting_position: number; car_number: string | null; drivers: { first_name: string; last_name: string } | null }[])
          .sort((a, b) => a.starting_position - b.starting_position)
          .map(l => ({
            pos: l.starting_position,
            name: l.drivers ? `${l.drivers.first_name} ${l.drivers.last_name}` : 'Unknown',
            car: l.car_number,
          })),
      }
    }
  }

  const nextEvent = upcomingEvents[0]
  const countdown = nextEvent ? formatCountdown(msUntil(nextEvent.event_date)) : null
  const tenantColor = '#22C55E' // fallback — ideally from tenant_config

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">

      {/* Header — track name prominent */}
      <header className="bg-zinc-950 border-b border-white/[0.06] sticky top-0 z-40">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="text-base font-black tracking-tight">{tenant.name}</h1>
            {tenant.city && (
              <p className="text-[11px] text-zinc-500">{tenant.city}{tenant.state ? `, ${tenant.state}` : ''} · Dirt Oval</p>
            )}
          </div>
          <nav className="flex items-center gap-3 text-xs text-zinc-500">
            <a href={`/${trackSlug}/standings`} className="hover:text-white transition-colors">Standings</a>
            <a href={`/${trackSlug}/events`} className="hover:text-white transition-colors">Schedule</a>
          </nav>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-5 space-y-5">

        {/* LIVE RACE — if in_progress, this is the hero */}
        {liveEvent && (
          <div
            className="rounded-2xl p-5 border"
            style={{ background: 'rgba(234,179,8,0.06)', borderColor: 'rgba(234,179,8,0.3)' }}
          >
            <div className="flex items-center gap-2 mb-3">
              <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
              <span className="text-xs font-bold text-yellow-400 uppercase tracking-widest">Live Now</span>
            </div>
            <h2 className="text-lg font-black text-white mb-1">{liveEvent.name}</h2>
            {liveRace ? (
              <>
                <p className="text-sm text-zinc-400 mb-4">
                  {liveRace.class_name} — {liveRace.type}
                  {liveRace.total > 0 && (
                    <span className="ml-2 text-yellow-400 font-bold">Lap {liveRace.lap}/{liveRace.total}</span>
                  )}
                </p>
                {/* Running order */}
                <div className="space-y-1.5">
                  {liveRace.lineup.slice(0, 10).map(entry => (
                    <div key={entry.pos} className="flex items-center gap-3">
                      <span className={`text-lg font-black w-7 text-right flex-shrink-0 ${entry.pos === 1 ? 'text-yellow-400' : entry.pos <= 3 ? 'text-white' : 'text-zinc-500'}`}>
                        {entry.pos}
                      </span>
                      <span className={`text-sm font-semibold ${entry.pos <= 3 ? 'text-white' : 'text-zinc-400'}`}>
                        {entry.name}
                      </span>
                      {entry.car && (
                        <span className="ml-auto text-xs font-mono text-zinc-600">#{entry.car}</span>
                      )}
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-zinc-500">Race in progress — results will post when complete.</p>
            )}
          </div>
        )}

        {/* Next event countdown */}
        {nextEvent && countdown && (
          <div className="bg-zinc-900/60 border border-white/[0.06] rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mb-0.5">Next Race Night</p>
              <p className="text-sm font-semibold text-white">{nextEvent.name}</p>
              <p className="text-xs text-zinc-500">{fmtDate(nextEvent.event_date)}</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-black text-white tabular-nums">{countdown}</p>
              <p className="text-[10px] text-zinc-600 uppercase tracking-wider">away</p>
            </div>
          </div>
        )}

        {/* Tonight's classes */}
        {classes.length > 0 && (
          <div className="bg-zinc-900/60 border border-white/[0.06] rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-white/[0.06]">
              <h2 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Active Classes</h2>
            </div>
            <div className="px-4 py-3 flex flex-wrap gap-2">
              {classes.map(cls => (
                <span
                  key={cls.id}
                  className="text-xs font-bold px-3 py-1.5 rounded-full text-white"
                  style={{ background: 'rgba(224,58,47,0.15)', border: '1px solid rgba(224,58,47,0.25)', color: tenantColor }}
                >
                  {cls.name}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Points standings — top 5 per class */}
        {programs.length > 0 && (
          <div className="bg-zinc-900/60 border border-white/[0.06] rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-white/[0.06] flex items-center justify-between">
              <h2 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Points Leaders</h2>
              <a href={`/${trackSlug}/standings`} className="text-[10px] font-bold uppercase tracking-widest" style={{ color: tenantColor }}>
                Full Standings →
              </a>
            </div>
            {programs
              .sort((a, b) => (a.classes?.sort_order ?? 99) - (b.classes?.sort_order ?? 99))
              .map(prog => {
                const top5 = [...(prog.points_standings ?? [])]
                  .sort((a, b) => b.points - a.points)
                  .slice(0, 5)
                if (top5.length === 0) return null
                return (
                  <div key={prog.id}>
                    <div className="px-4 py-2 bg-zinc-800/40 border-y border-white/[0.04]">
                      <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">{prog.classes?.name}</p>
                    </div>
                    <div className="divide-y divide-white/[0.03]">
                      {top5.map((s, i) => (
                        <div key={s.id} className={`flex items-center px-4 py-3 ${i === 0 ? 'bg-yellow-950/10' : ''}`}>
                          <span className={`text-sm font-black w-6 mr-3 ${i === 0 ? 'text-yellow-400' : 'text-zinc-600'}`}>{i + 1}</span>
                          <span className={`text-sm font-semibold flex-1 ${i === 0 ? 'text-white' : 'text-zinc-400'}`}>
                            {s.drivers ? `${s.drivers.first_name} ${s.drivers.last_name}` : 'Unknown'}
                          </span>
                          <span className={`text-sm font-black tabular-nums ${i === 0 ? 'text-white' : 'text-zinc-500'}`}>{s.points}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
          </div>
        )}

        {/* Upcoming schedule */}
        {upcomingEvents.length > 0 && (
          <div className="bg-zinc-900/60 border border-white/[0.06] rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-white/[0.06] flex items-center justify-between">
              <h2 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Upcoming</h2>
              <a href={`/${trackSlug}/events`} className="text-[10px] font-bold uppercase tracking-widest" style={{ color: tenantColor }}>
                Full Schedule →
              </a>
            </div>
            <div className="divide-y divide-white/[0.03]">
              {upcomingEvents.map(ev => (
                <div key={ev.id} className="flex items-center px-4 py-3 gap-3">
                  <div className="text-center w-9 flex-shrink-0">
                    <div className="text-[9px] font-bold text-zinc-700 uppercase">
                      {new Date(ev.event_date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short' })}
                    </div>
                    <div className="text-xl font-black text-white leading-tight">
                      {new Date(ev.event_date + 'T12:00:00').getDate()}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{ev.name}</p>
                    {ev.notes && <p className="text-xs text-zinc-600 truncate mt-0.5">{ev.notes}</p>}
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wide flex-shrink-0 ${
                    ev.status === 'open' ? 'bg-green-900/40 text-green-400' : 'bg-zinc-800 text-zinc-500'
                  }`}>
                    {ev.status === 'open' ? 'Open' : 'Upcoming'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent results */}
        {recentEvents.length > 0 && (
          <div className="bg-zinc-900/60 border border-white/[0.06] rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-white/[0.06]">
              <h2 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Recent Results</h2>
            </div>
            <div className="divide-y divide-white/[0.03]">
              {recentEvents.map(ev => (
                <a
                  key={ev.id}
                  href={`/${trackSlug}/results/${ev.id}`}
                  className="flex items-center justify-between px-4 py-3 hover:bg-white/[0.02] transition-colors"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{ev.name}</p>
                    <p className="text-xs text-zinc-600 mt-0.5">{fmtDate(ev.event_date)}</p>
                  </div>
                  <span className="text-xs font-semibold" style={{ color: tenantColor }}>Results →</span>
                </a>
              ))}
            </div>
          </div>
        )}

        {!liveEvent && upcomingEvents.length === 0 && recentEvents.length === 0 && (
          <div className="text-center py-16">
            <p className="text-zinc-600 text-sm">Season schedule coming soon.</p>
          </div>
        )}

      </main>

      <footer className="border-t border-white/[0.05] mt-10 py-6 px-4">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <p className="text-[10px] text-zinc-700">Powered by <a href="/home" className="text-zinc-600 hover:text-zinc-400">Turn4</a></p>
          <p className="text-[10px] text-zinc-700">Racing Never Stops</p>
        </div>
      </footer>
    </div>
  )
}
