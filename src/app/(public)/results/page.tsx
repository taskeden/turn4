import { createAdminClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Results — Turn4',
  description: 'Recent race results across the Turn4 network. Feature winners, lap counts, and race-by-race results.',
}

export const revalidate = 30

function fmtDate(d: string) {
  return new Date(`${d}T12:00:00`).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  })
}

function posLabel(p: number) {
  if (p === 1) return '1st'
  if (p === 2) return '2nd'
  if (p === 3) return '3rd'
  return `${p}th`
}

export default async function ResultsPage() {
  const supabase = createAdminClient()

  const { data: rawEvents } = await supabase
    .from('events')
    .select('id, name, event_date, tenant_id, tenants(id, name, slug, primary_color)')
    .eq('status', 'complete')
    .order('event_date', { ascending: false })
    .limit(30)

  const events = rawEvents ?? []
  const eventIds = events.map(e => e.id as string)

  const featureRacesRes = eventIds.length > 0
    ? await supabase
        .from('races')
        .select('id, event_id, scheduled_laps')
        .in('event_id', eventIds)
        .eq('race_type', 'feature')
        .eq('race_status', 'completed')
    : { data: [] as { id: string; event_id: string; scheduled_laps: number | null }[] }

  const featureRaces = featureRacesRes.data ?? []
  const featureRaceIds = featureRaces.map(r => r.id as string)

  const featureRaceByEventId: Record<string, { id: string; scheduled_laps: number | null }> = {}
  for (const r of featureRaces) {
    featureRaceByEventId[r.event_id as string] = { id: r.id as string, scheduled_laps: r.scheduled_laps }
  }

  type ResultRow = {
    race_id: string
    finishing_position: number | null
    driver_id: string
    drivers: { first_name: string; last_name: string } | null
  }

  const resultsRes = featureRaceIds.length > 0
    ? await supabase
        .from('results')
        .select('race_id, finishing_position, driver_id, drivers(first_name, last_name)')
        .in('race_id', featureRaceIds)
        .lte('finishing_position', 5)
        .order('finishing_position', { ascending: true })
    : { data: [] as ResultRow[] }

  const resultsByRace: Record<string, ResultRow[]> = {}
  for (const r of (resultsRes.data ?? []) as unknown as ResultRow[]) {
    if (!resultsByRace[r.race_id]) resultsByRace[r.race_id] = []
    resultsByRace[r.race_id].push(r)
  }

  type TenantShape = { id: string; name: string; slug: string; primary_color: string | null }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <header className="border-b border-white/[0.05] bg-[#0a0a0a]/90 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-5 h-14 flex items-center justify-between gap-6">
          <a href="/" className="flex items-center gap-2 flex-shrink-0">
            <div className="w-7 h-7 rounded-lg bg-[#22C55E] flex items-center justify-center">
              <span className="text-black font-black text-[11px] tracking-tight">T4</span>
            </div>
            <span className="font-black text-white tracking-tight text-sm">TURN4</span>
          </a>
          <nav className="hidden sm:flex items-center gap-6 text-sm text-zinc-500">
            <a href="/tracks" className="hover:text-white transition-colors">Tracks</a>
            <a href="/drivers" className="hover:text-white transition-colors">Drivers</a>
            <a href="/results" className="text-white font-semibold transition-colors">Results</a>
          </nav>
          <a
            href="/login"
            className="text-xs font-bold text-zinc-400 hover:text-white border border-zinc-700 hover:border-zinc-500 px-4 py-1.5 rounded-lg transition-colors flex-shrink-0"
          >
            Sign In
          </a>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-5 py-12">
        <div className="mb-10">
          <p className="text-[11px] font-black text-[#22C55E] tracking-[0.18em] uppercase mb-2">Network</p>
          <h1 className="text-4xl font-black text-white mb-3">Recent Results</h1>
          <p className="text-zinc-500 text-sm">Feature results across the Turn4 network</p>
        </div>

        {events.length === 0 ? (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl px-6 py-16 text-center">
            <p className="text-zinc-500 text-sm">No completed events yet. Check back after race night.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {events.map(ev => {
              const tenant = ev.tenants as unknown as TenantShape | null
              const trackColor = tenant?.primary_color ?? '#22C55E'
              const featureRace = featureRaceByEventId[ev.id as string]
              const topResults = featureRace ? (resultsByRace[featureRace.id] ?? []) : []
              const winner = topResults[0] ?? null

              return (
                <a
                  key={ev.id as string}
                  href={tenant ? `/${tenant.slug}` : '#'}
                  className="block bg-zinc-900 border border-zinc-800 hover:border-zinc-600 rounded-2xl overflow-hidden transition-all group"
                >
                  {/* Event header */}
                  <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800/60" style={{ borderLeftWidth: 3, borderLeftColor: trackColor }}>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-black tracking-widest uppercase" style={{ color: trackColor }}>
                          {tenant?.name ?? 'Unknown Track'}
                        </span>
                        <span className="text-zinc-700">·</span>
                        <span className="text-[10px] text-zinc-500">{fmtDate(ev.event_date as string)}</span>
                      </div>
                      <h3 className="font-black text-white text-sm leading-tight truncate group-hover:text-[#22C55E] transition-colors">
                        {ev.name as string}
                      </h3>
                    </div>
                    {featureRace?.scheduled_laps && (
                      <span className="text-xs text-zinc-600 flex-shrink-0 ml-4">
                        {featureRace.scheduled_laps} laps
                      </span>
                    )}
                  </div>

                  {/* Results */}
                  {topResults.length === 0 ? (
                    <div className="px-5 py-4 text-xs text-zinc-600">Feature results not yet posted.</div>
                  ) : (
                    <div className="divide-y divide-zinc-800/40">
                      {topResults.map(r => {
                        const pos = r.finishing_position ?? 0
                        const drv = r.drivers
                        const isWin = pos === 1
                        return (
                          <div key={r.race_id + '-' + r.driver_id} className={`flex items-center gap-3 px-5 py-3 ${isWin ? 'bg-yellow-950/10' : ''}`}>
                            <span className={`text-sm font-black w-6 tabular-nums flex-shrink-0 ${isWin ? 'text-yellow-400' : pos === 2 ? 'text-zinc-300' : pos === 3 ? 'text-amber-700' : 'text-zinc-600'}`}>
                              {posLabel(pos)}
                            </span>
                            <span className={`text-sm flex-1 ${isWin ? 'font-black text-white' : 'font-medium text-zinc-300'}`}>
                              {drv ? `${drv.first_name} ${drv.last_name}` : '—'}
                            </span>
                            {isWin && <span className="text-xs text-yellow-500 flex-shrink-0">Winner</span>}
                          </div>
                        )
                      })}
                    </div>
                  )}

                  <div className="px-5 py-3 text-[10px] text-zinc-700 group-hover:text-zinc-400 transition-colors text-right border-t border-zinc-800/40">
                    Full results at {tenant?.name ?? 'track page'} →
                  </div>
                </a>
              )
            })}
          </div>
        )}
      </main>

      <footer className="border-t border-white/[0.05] py-8 px-5 text-center mt-12">
        <a href="/" className="text-[11px] text-zinc-700 hover:text-zinc-400 transition-colors">
          Powered by <span className="font-bold text-[#22C55E]">Turn4</span>
        </a>
      </footer>
    </div>
  )
}
