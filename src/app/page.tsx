import { createClient, createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { THE_HANDLE_TENANT_ID } from '@/lib/constants/tenant'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Turn4 — The Operating System for Go Kart Racing',
  description: 'Real-time race management, live scoring, driver standings, and purse tracking. Built for go kart tracks.',
}

interface StandingRow {
  position: number
  driver_name: string
  car_number: string
  car_color: string
  points_total: number
  wins: number
}

interface UpcomingEvent {
  id: string
  name: string
  start_date: string
  status: string
}

export default async function LandingPage() {
  // Auth check — redirect logged-in users straight to dashboard
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user) redirect('/dashboard')

  // Fetch public data with admin client (bypasses RLS for public reads)
  const admin = createAdminClient()
  const today = new Date().toISOString()

  const [
    driverCountResult,
    raceNightCountResult,
    financialsResult,
    standingsResult,
    upcomingResult,
  ] = await Promise.all([
    admin.from('driver_track_history').select('*', { count: 'exact', head: true }).eq('tenant_id', THE_HANDLE_TENANT_ID),
    admin.from('events').select('*', { count: 'exact', head: true }).eq('tenant_id', THE_HANDLE_TENANT_ID).eq('status', 'complete').gte('start_date', '2026-01-01'),
    admin.from('event_financials').select('purse_paid_out').eq('tenant_id', THE_HANDLE_TENANT_ID),
    admin.from('points_standings').select('position, points_total, wins, driver_id').eq('tenant_id', THE_HANDLE_TENANT_ID).order('position', { ascending: true }).limit(5),
    admin.from('events').select('id, name, start_date, status').eq('tenant_id', THE_HANDLE_TENANT_ID).gte('start_date', today).in('status', ['published', 'registration_open']).order('start_date', { ascending: true }).limit(3),
  ])

  const driverCount = driverCountResult.count ?? 0
  const raceNightCount = raceNightCountResult.count ?? 0
  const totalPurse = (financialsResult.data ?? []).reduce((sum, f) => sum + (Number(f.purse_paid_out) || 0), 0)

  // Enrich standings with driver + car data
  const standingsRaw = standingsResult.data ?? []
  const driverIds = standingsRaw.map(s => s.driver_id as string).filter(Boolean)

  const standings: StandingRow[] = []
  if (driverIds.length > 0) {
    const [driversResult, carsResult] = await Promise.all([
      admin.from('drivers').select('id, first_name, last_name').in('id', driverIds),
      admin.from('cars').select('driver_id, car_number, color').in('driver_id', driverIds).eq('is_primary', true),
    ])
    const driverMap: Record<string, string> = {}
    for (const d of driversResult.data ?? []) {
      driverMap[d.id as string] = `${d.first_name} ${d.last_name}`
    }
    const carMap: Record<string, { number: string; color: string }> = {}
    for (const c of carsResult.data ?? []) {
      carMap[c.driver_id as string] = { number: c.car_number as string, color: (c.color as string) ?? '#22C55E' }
    }
    for (const s of standingsRaw) {
      const driverId = s.driver_id as string
      standings.push({
        position: s.position as number,
        driver_name: driverMap[driverId] ?? 'Unknown',
        car_number: carMap[driverId]?.number ?? '?',
        car_color: carMap[driverId]?.color ?? '#22C55E',
        points_total: s.points_total as number,
        wins: s.wins as number,
      })
    }
  }

  const upcomingEvents: UpcomingEvent[] = (upcomingResult.data ?? []).map(e => ({
    id: e.id as string,
    name: e.name as string,
    start_date: e.start_date as string,
    status: e.status as string,
  }))

  const purseFormatted = totalPurse >= 1000
    ? `$${(totalPurse / 1000).toFixed(0)}K`
    : `$${totalPurse.toFixed(0)}`

  return (
    <div className="min-h-screen bg-[#080808] text-white">
      {/* Nav */}
      <header className="fixed top-0 inset-x-0 z-50 border-b border-white/[0.06] backdrop-blur-md bg-[#080808]/80">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#22C55E] flex items-center justify-center">
              <span className="text-black font-black text-xs">T4</span>
            </div>
            <span className="font-black text-white tracking-tight">TURN4</span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm text-zinc-500">
            <a href="#how-it-works" className="hover:text-white transition-colors">How it works</a>
            <a href="#standings" className="hover:text-white transition-colors">Standings</a>
            <a href="/login" className="text-white font-semibold hover:text-[#22C55E] transition-colors">Sign in</a>
          </nav>
          <a href="/login" className="md:hidden text-sm font-semibold text-white">Sign in →</a>
        </div>
      </header>

      {/* Hero */}
      <section className="pt-32 pb-24 px-6">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.15em] uppercase text-[#22C55E] bg-[#22C55E]/10 border border-[#22C55E]/20 rounded-full px-4 py-2 mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
            Now live at YardKartz — The Handle
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[0.95] mb-6">
            The operating system
            <br />
            <span className="text-[#22C55E]">for go kart racing.</span>
          </h1>

          <p className="text-xl text-zinc-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            Real-time check-in, live scoring, driver profiles, points championships, and purse tracking — all in one place. Race night runs itself.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href="/login"
              className="inline-flex items-center gap-2 bg-[#22C55E] text-black font-black px-8 py-4 rounded-xl hover:bg-green-400 transition-colors text-base"
            >
              Get started free
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </a>
            <a
              href="#standings"
              className="inline-flex items-center gap-2 text-zinc-400 hover:text-white transition-colors font-semibold text-base px-8 py-4"
            >
              View standings
            </a>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 px-6 border-y border-white/[0.05]">
        <div className="max-w-4xl mx-auto grid grid-cols-3 gap-8 text-center">
          <div>
            <p className="text-4xl sm:text-5xl font-black text-white tabular-nums">{driverCount}</p>
            <p className="text-sm text-zinc-500 mt-1">Drivers racing</p>
          </div>
          <div>
            <p className="text-4xl sm:text-5xl font-black text-white tabular-nums">{raceNightCount}</p>
            <p className="text-sm text-zinc-500 mt-1">Race nights run</p>
          </div>
          <div>
            <p className="text-4xl sm:text-5xl font-black text-[#22C55E] tabular-nums">{purseFormatted}</p>
            <p className="text-sm text-zinc-500 mt-1">Purse paid out</p>
          </div>
        </div>
      </section>

      {/* Upcoming Events */}
      {upcomingEvents.length > 0 && (
        <section className="py-16 px-6">
          <div className="max-w-3xl mx-auto">
            <p className="text-xs font-bold tracking-[0.15em] uppercase text-zinc-600 mb-4 text-center">
              YardKartz — The Handle
            </p>
            <h2 className="text-2xl font-black text-white text-center mb-8">Next up</h2>
            <div className="space-y-3">
              {upcomingEvents.map(event => {
                const d = new Date(event.start_date)
                const isLive = event.status === 'in_progress'
                return (
                  <div key={event.id} className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl px-6 py-4 flex items-center gap-5">
                    <div className="text-center w-10 flex-shrink-0">
                      <p className="text-[9px] font-bold text-zinc-600 tracking-wider uppercase">
                        {d.toLocaleDateString('en-US', { month: 'short' })}
                      </p>
                      <p className="text-3xl font-black text-white leading-tight">{d.getDate()}</p>
                    </div>
                    <div className="w-px h-10 bg-zinc-800 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="font-semibold text-white">{event.name}</p>
                      <p className="text-xs text-zinc-600 mt-0.5">
                        {d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                      </p>
                    </div>
                    {isLive && (
                      <span className="flex items-center gap-1.5 text-xs font-bold text-yellow-400 bg-yellow-950/60 border border-yellow-900/50 px-2.5 py-1 rounded-full">
                        <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-pulse" />
                        LIVE
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {/* Points standings preview */}
      {standings.length > 0 && (
        <section id="standings" className="py-16 px-6 bg-zinc-950/50">
          <div className="max-w-3xl mx-auto">
            <p className="text-xs font-bold tracking-[0.15em] uppercase text-[#22C55E] mb-2 text-center">
              2026 Season
            </p>
            <h2 className="text-2xl font-black text-white text-center mb-2">Stock Predator Championship</h2>
            <p className="text-sm text-zinc-500 text-center mb-8">Current standings</p>

            <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/[0.06]">
                    <th className="text-left px-5 py-3 text-xs font-bold text-zinc-600 uppercase tracking-wider w-12">Pos</th>
                    <th className="text-left px-3 py-3 text-xs font-bold text-zinc-600 uppercase tracking-wider w-14">No.</th>
                    <th className="text-left px-3 py-3 text-xs font-bold text-zinc-600 uppercase tracking-wider">Driver</th>
                    <th className="text-right px-4 py-3 text-xs font-bold text-zinc-600 uppercase tracking-wider hidden sm:table-cell">Wins</th>
                    <th className="text-right px-5 py-3 text-xs font-bold text-zinc-600 uppercase tracking-wider">Points</th>
                  </tr>
                </thead>
                <tbody>
                  {standings.map((row, i) => {
                    const isLeader = row.position === 1
                    return (
                      <tr
                        key={row.position}
                        className={`border-b border-white/[0.03] ${isLeader ? 'bg-yellow-950/20' : i % 2 === 0 ? '' : 'bg-white/[0.015]'}`}
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-1.5">
                            {isLeader && (
                              <svg className="w-3 h-3 text-yellow-500 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                              </svg>
                            )}
                            <span className={`text-base font-black tabular-nums ${isLeader ? 'text-yellow-400' : 'text-zinc-500'}`}>{row.position}</span>
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <span
                            className="inline-flex items-center justify-center min-w-[2rem] px-1.5 py-0.5 rounded text-xs font-black border"
                            style={{ color: row.car_color, borderColor: `${row.car_color}40`, backgroundColor: `${row.car_color}12` }}
                          >
                            {row.car_number}
                          </span>
                        </td>
                        <td className="px-3 py-3.5">
                          <span className={`font-semibold ${i < 3 ? 'text-white' : 'text-zinc-200'}`}>{row.driver_name}</span>
                        </td>
                        <td className="px-4 py-3.5 text-right tabular-nums hidden sm:table-cell">
                          <span className={row.wins > 0 ? 'text-yellow-400 font-bold' : 'text-zinc-600'}>{row.wins}</span>
                        </td>
                        <td className="px-5 py-3.5 text-right tabular-nums">
                          <span className={`font-black text-base ${isLeader ? 'text-yellow-300' : 'text-white'}`}>{(row.points_total ?? 0).toLocaleString()}</span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              <div className="px-5 py-3 border-t border-white/[0.04] text-center">
                <a href="/login" className="text-xs font-bold text-[#22C55E] hover:text-green-400 transition-colors">
                  Sign in to see full standings →
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* How it works */}
      <section id="how-it-works" className="py-20 px-6">
        <div className="max-w-4xl mx-auto">
          <p className="text-xs font-bold tracking-[0.15em] uppercase text-zinc-600 mb-2 text-center">
            Simple by design
          </p>
          <h2 className="text-3xl font-black text-white text-center mb-16">Race night in three steps</h2>

          <div className="grid sm:grid-cols-3 gap-8">
            {[
              {
                n: '01',
                title: 'Check in drivers',
                body: 'Drivers check in on arrival. Assign car numbers, collect entry fees, and build your grid automatically.',
                icon: 'M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z',
              },
              {
                n: '02',
                title: 'Run the races',
                body: 'Score heats, B-mains, and features in real time. Results update live as each race finishes.',
                icon: 'M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 010 1.972l-11.54 6.347a1.125 1.125 0 01-1.667-.986V5.653z',
              },
              {
                n: '03',
                title: 'Pay out the purse',
                body: 'Track financials, entry fees, and payouts automatically. Print results and share standings instantly.',
                icon: 'M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941',
              },
            ].map(step => (
              <div key={step.n} className="text-center">
                <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-white/[0.06] flex items-center justify-center mx-auto mb-5">
                  <svg className="w-6 h-6 text-[#22C55E]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d={step.icon} />
                  </svg>
                </div>
                <p className="text-[10px] font-black text-zinc-700 tracking-[0.2em] mb-2">{step.n}</p>
                <h3 className="text-lg font-black text-white mb-3">{step.title}</h3>
                <p className="text-sm text-zinc-500 leading-relaxed">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature highlights */}
      <section className="py-16 px-6 bg-zinc-950/60 border-y border-white/[0.05]">
        <div className="max-w-4xl mx-auto grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'Live scoring', desc: 'Results update in real time as races finish' },
            { label: 'Driver profiles', desc: 'Lifetime stats, history, and car colors' },
            { label: 'Points seasons', desc: 'Full championship standings, auto-calculated' },
            { label: 'Purse tracking', desc: 'Entry fees and payouts, always balanced' },
          ].map(f => (
            <div key={f.label} className="bg-zinc-900/50 border border-white/[0.06] rounded-xl p-5">
              <div className="w-2 h-2 rounded-full bg-[#22C55E] mb-3" />
              <p className="font-bold text-white text-sm mb-1">{f.label}</p>
              <p className="text-xs text-zinc-500">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-4xl sm:text-5xl font-black text-white mb-6 leading-tight">
            Ready to run a better
            <br />
            <span className="text-[#22C55E]">race night?</span>
          </h2>
          <p className="text-zinc-400 mb-10 text-lg">
            Join YardKartz — The Handle and every track that runs on Turn4.
          </p>
          <a
            href="/login"
            className="inline-flex items-center gap-2 bg-[#22C55E] text-black font-black px-10 py-4 rounded-xl hover:bg-green-400 transition-colors text-lg"
          >
            Get started free
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.05] py-10 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-[#22C55E] flex items-center justify-center">
              <span className="text-black font-black text-[10px]">T4</span>
            </div>
            <span className="font-black text-zinc-400 text-sm">TURN4</span>
          </div>
          <p className="text-xs text-zinc-700">
            Built for race tracks. Powered by Turn4.
          </p>
          <div className="flex items-center gap-4 text-xs text-zinc-600">
            <a href="/login" className="hover:text-zinc-400 transition-colors">Sign in</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
