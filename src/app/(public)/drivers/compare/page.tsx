import { createAdminClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import NavSearch from '@/components/public/nav-search'
import CompareSearch from './compare-search'

export const metadata: Metadata = {
  title: 'Head-to-Head — Turn4',
  description: 'Compare any two drivers head-to-head. Race history, win record, and average finishing position.',
}

export const revalidate = 60

function posLabel(p: number) {
  if (p === 1) return '1st'
  if (p === 2) return '2nd'
  if (p === 3) return '3rd'
  return `${p}th`
}

function fmtDate(d: string) {
  return new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string }>
}) {
  const { a: idA, b: idB } = await searchParams
  const admin = createAdminClient()

  // Always fetch all active drivers for the search pickers
  const [allDriversRes, allCarsRes] = await Promise.all([
    admin.from('drivers').select('id, first_name, last_name, city, state').eq('is_active', true).order('last_name'),
    admin.from('cars').select('driver_id, car_number, color').eq('is_primary', true).eq('is_active', true),
  ])

  const allDrivers = allDriversRes.data ?? []
  const carByDriver: Record<string, { number: string; color: string }> = {}
  for (const c of allCarsRes.data ?? []) {
    carByDriver[c.driver_id as string] = { number: c.car_number as string, color: (c.color as string) ?? '#ff5a1f' }
  }

  const driverOptions = allDrivers.map(d => ({
    id: d.id as string,
    name: `${d.first_name} ${d.last_name}`,
    location: [d.city, d.state].filter(Boolean).join(', ') || null,
    carNumber: carByDriver[d.id as string]?.number ?? '?',
    carColor: carByDriver[d.id as string]?.color ?? '#ff5a1f',
  }))

  // No comparison yet — show search UI only
  if (!idA || !idB || idA === idB) {
    return (
      <div className="min-h-screen bg-[#1A1A1A] text-white">
        <Header />
        <main className="max-w-2xl mx-auto px-4 py-10">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-black text-white mb-2">Head-to-Head</h1>
            <p className="text-zinc-400 text-sm">Pick two drivers to compare their race history.</p>
          </div>
          <CompareSearch drivers={driverOptions} selectedA={idA ?? null} selectedB={idB ?? null} />
        </main>
        <Footer />
      </div>
    )
  }

  // Fetch both drivers
  const [driverARes, driverBRes] = await Promise.all([
    admin.from('drivers').select('id, first_name, last_name, city, state').eq('id', idA).single(),
    admin.from('drivers').select('id, first_name, last_name, city, state').eq('id', idB).single(),
  ])

  if (!driverARes.data || !driverBRes.data) {
    return (
      <div className="min-h-screen bg-[#1A1A1A] text-white">
        <Header />
        <main className="max-w-2xl mx-auto px-4 py-10 text-center">
          <p className="text-zinc-500">One or both drivers not found.</p>
          <a href="/drivers/compare" className="text-[#ff5a1f] text-sm mt-4 inline-block">Try again →</a>
        </main>
        <Footer />
      </div>
    )
  }

  const dA = driverARes.data
  const dB = driverBRes.data
  const carA = carByDriver[idA] ?? { number: '?', color: '#ff5a1f' }
  const carB = carByDriver[idB] ?? { number: '?', color: '#ff5a1f' }
  const nameA = `${dA.first_name} ${dA.last_name}`
  const nameB = `${dB.first_name} ${dB.last_name}`

  // Fetch completed feature results for both drivers
  type ResultRow = {
    id: string
    race_id: string
    finishing_position: number | null
    races: {
      id: string
      race_type: string
      race_status: string
      event_id: string
      events: { id: string; name: string; event_date: string; tenants: { slug: string; name: string } | null } | null
    } | null
  }

  const [resARes, resBRes] = await Promise.all([
    admin.from('results')
      .select('id, race_id, finishing_position, races(id, race_type, race_status:status, event_id, events(id, name, event_date, tenants(slug, name)))')
      .eq('driver_id', idA)
      .order('created_at', { ascending: false })
      .limit(200),
    admin.from('results')
      .select('id, race_id, finishing_position, races(id, race_type, race_status:status, event_id, events(id, name, event_date, tenants(slug, name)))')
      .eq('driver_id', idB)
      .order('created_at', { ascending: false })
      .limit(200),
  ])

  const resultsA = ((resARes.data ?? []) as unknown as ResultRow[]).filter(
    r => r.races?.race_type === 'feature' && r.races?.race_status === 'complete'
  )
  const resultsB = ((resBRes.data ?? []) as unknown as ResultRow[]).filter(
    r => r.races?.race_type === 'feature' && r.races?.race_status === 'complete'
  )

  // Build race_id → result maps
  const mapA = new Map(resultsA.map(r => [r.race_id, r]))
  const mapB = new Map(resultsB.map(r => [r.race_id, r]))

  // Find shared race IDs (both competed in the same feature)
  const sharedRaceIds = [...mapA.keys()].filter(id => mapB.has(id))

  // Build meetings list sorted by date desc
  const meetings = sharedRaceIds
    .map(raceId => {
      const a = mapA.get(raceId)!
      const b = mapB.get(raceId)!
      const event = a.races?.events
      return {
        raceId,
        eventName: event?.name ?? '—',
        eventDate: event?.event_date ?? '',
        trackName: event?.tenants?.name ?? '—',
        trackSlug: event?.tenants?.slug ?? null,
        eventId: event?.id ?? null,
        posA: a.finishing_position,
        posB: b.finishing_position,
        aWon: (a.finishing_position ?? 99) < (b.finishing_position ?? 99),
      }
    })
    .sort((x, y) => (y.eventDate > x.eventDate ? 1 : -1))

  const total = meetings.length
  const aWins = meetings.filter(m => m.aWon).length
  const bWins = total - aWins

  const validA = meetings.filter(m => m.posA != null)
  const validB = meetings.filter(m => m.posB != null)
  const avgA = validA.length > 0 ? (validA.reduce((s, m) => s + m.posA!, 0) / validA.length).toFixed(1) : '—'
  const avgB = validB.length > 0 ? (validB.reduce((s, m) => s + m.posB!, 0) / validB.length).toFixed(1) : '—'

  const aLeads = aWins > bWins
  const bLeads = bWins > aWins

  return (
    <div className="min-h-screen bg-[#1A1A1A] text-white">
      <Header />

      <main className="max-w-2xl mx-auto px-4 pb-12">
        {/* Driver matchup header */}
        <div className="py-8">
          <p className="text-[10px] font-black text-zinc-600 uppercase tracking-widest text-center mb-6">Head-to-Head</p>
          <div className="flex items-center gap-4">
            {/* Driver A */}
            <div className="flex-1 text-center">
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black border-2 mx-auto mb-3"
                style={{ color: carA.color, borderColor: carA.color, background: `${carA.color}15` }}
              >
                {carA.number}
              </div>
              <a href={`/drivers/${idA}`} className="block text-base font-black text-white hover:text-[#ff5a1f] transition-colors leading-tight">
                {nameA}
              </a>
              {(dA.city || dA.state) && (
                <p className="text-xs text-zinc-600 mt-1">{[dA.city, dA.state].filter(Boolean).join(', ')}</p>
              )}
            </div>

            {/* VS */}
            <div className="flex-shrink-0 text-center">
              <p className="text-2xl font-black text-zinc-700">VS</p>
            </div>

            {/* Driver B */}
            <div className="flex-1 text-center">
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black border-2 mx-auto mb-3"
                style={{ color: carB.color, borderColor: carB.color, background: `${carB.color}15` }}
              >
                {carB.number}
              </div>
              <a href={`/drivers/${idB}`} className="block text-base font-black text-white hover:text-[#ff5a1f] transition-colors leading-tight">
                {nameB}
              </a>
              {(dB.city || dB.state) && (
                <p className="text-xs text-zinc-600 mt-1">{[dB.city, dB.state].filter(Boolean).join(', ')}</p>
              )}
            </div>
          </div>
        </div>

        {total === 0 ? (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 text-center mb-6">
            <p className="text-zinc-400 font-semibold">No shared feature races found.</p>
            <p className="text-zinc-600 text-sm mt-1">These drivers haven't competed in the same feature race on Turn4 yet.</p>
          </div>
        ) : (
          <>
            {/* Record card */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden mb-6">
              <div className="grid grid-cols-3 divide-x divide-zinc-800">
                <div className={`p-5 text-center ${aLeads ? 'bg-[#ff5a1f]/5' : ''}`}>
                  <p className={`text-4xl font-black tabular-nums ${aLeads ? 'text-[#ff5a1f]' : 'text-white'}`}>{aWins}</p>
                  <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mt-1">
                    {nameA.split(' ')[0]} Wins
                  </p>
                </div>
                <div className="p-5 text-center">
                  <p className="text-4xl font-black text-zinc-500 tabular-nums">{total}</p>
                  <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mt-1">Meetings</p>
                </div>
                <div className={`p-5 text-center ${bLeads ? 'bg-[#ff5a1f]/5' : ''}`}>
                  <p className={`text-4xl font-black tabular-nums ${bLeads ? 'text-[#ff5a1f]' : 'text-white'}`}>{bWins}</p>
                  <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mt-1">
                    {nameB.split(' ')[0]} Wins
                  </p>
                </div>
              </div>
              {/* Win bar */}
              {total > 0 && (
                <div className="flex h-1.5">
                  <div className="bg-[#ff5a1f] transition-all" style={{ width: `${(aWins / total) * 100}%` }} />
                  <div className="bg-zinc-700 flex-1" />
                </div>
              )}
              {/* Avg finish */}
              <div className="grid grid-cols-2 divide-x divide-zinc-800 border-t border-zinc-800">
                <div className="px-5 py-3 text-center">
                  <p className="text-lg font-black text-white tabular-nums">{avgA}</p>
                  <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Avg Finish</p>
                </div>
                <div className="px-5 py-3 text-center">
                  <p className="text-lg font-black text-white tabular-nums">{avgB}</p>
                  <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Avg Finish</p>
                </div>
              </div>
            </div>

            {/* Meeting history */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-zinc-800">
                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Meeting History</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-zinc-800">
                      <th className="text-left px-4 py-2.5 text-[10px] font-bold text-zinc-600 uppercase">Event</th>
                      <th className="text-right px-3 py-2.5 text-[10px] font-bold text-zinc-600 uppercase">{nameA.split(' ')[0]}</th>
                      <th className="text-right px-4 py-2.5 text-[10px] font-bold text-zinc-600 uppercase">{nameB.split(' ')[0]}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60">
                    {meetings.slice(0, 20).map(m => (
                      <tr key={m.raceId} className={m.aWon ? 'bg-[#ff5a1f]/[0.03]' : 'bg-zinc-800/[0.03]'}>
                        <td className="px-4 py-3">
                          {m.eventId && m.trackSlug ? (
                            <a href={`/${m.trackSlug}/results/${m.eventId}`} className="hover:text-[#ff5a1f] transition-colors">
                              <p className="font-medium text-white leading-tight text-xs">{m.eventName}</p>
                              <p className="text-[11px] text-zinc-500 mt-0.5">{m.eventDate ? fmtDate(m.eventDate) : ''} · {m.trackName}</p>
                            </a>
                          ) : (
                            <>
                              <p className="font-medium text-white leading-tight text-xs">{m.eventName}</p>
                              <p className="text-[11px] text-zinc-500 mt-0.5">{m.eventDate ? fmtDate(m.eventDate) : ''} · {m.trackName}</p>
                            </>
                          )}
                        </td>
                        <td className="px-3 py-3 text-right">
                          <span className={`font-black text-sm ${m.posA === 1 ? 'text-yellow-400' : m.aWon ? 'text-[#ff5a1f]' : 'text-zinc-500'}`}>
                            {m.posA != null ? posLabel(m.posA) : '—'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className={`font-black text-sm ${m.posB === 1 ? 'text-yellow-400' : !m.aWon ? 'text-[#ff5a1f]' : 'text-zinc-500'}`}>
                            {m.posB != null ? posLabel(m.posB) : '—'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {meetings.length > 20 && (
                <div className="px-4 py-3 border-t border-zinc-800">
                  <p className="text-xs text-zinc-600">Showing 20 of {meetings.length} meetings</p>
                </div>
              )}
            </div>
          </>
        )}

        {/* Change drivers */}
        <div className="mt-6">
          <CompareSearch drivers={driverOptions} selectedA={idA} selectedB={idB} />
        </div>
      </main>

      <Footer />
    </div>
  )
}

function Header() {
  return (
    <header className="border-b border-white/[0.05] bg-[#1A1A1A]/90 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
        <a href="/" className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-[#ff5a1f] flex items-center justify-center">
            <span className="text-black font-black text-[10px]">T4</span>
          </div>
          <span className="text-xs font-black text-zinc-400">TURN4</span>
        </a>
        <div className="flex items-center gap-3">
          <NavSearch />
          <a href="/drivers" className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors">← Drivers</a>
        </div>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="border-t border-white/[0.05] py-6 px-4 text-center">
      <a href="/" className="text-[11px] text-zinc-700 hover:text-zinc-400 transition-colors">
        Powered by <span className="font-bold text-[#ff5a1f]">Turn4</span>
      </a>
    </footer>
  )
}
