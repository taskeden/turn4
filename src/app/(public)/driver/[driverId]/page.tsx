import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import NavSearch from '@/components/public/nav-search'

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ driverId: string }>
}): Promise<Metadata> {
  const { driverId } = await params
  const admin = createAdminClient()
  const { data: driver } = await admin
    .from('drivers')
    .select('first_name, last_name, city, state, bio, cars(car_number, color)')
    .eq('id', driverId)
    .single()
  if (!driver) return { title: 'Driver — Turn4' }
  const cars = (driver.cars as unknown as { car_number: string; color: string | null }[]) ?? []
  const car = cars[0]
  const name = `${driver.first_name} ${driver.last_name}`
  const location = [driver.city, driver.state].filter(Boolean).join(', ')
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://turn4.live'
  const ogImage = `${siteUrl}/api/og/driver/${driverId}`
  return {
    title: `${name}${car ? ` #${car.car_number}` : ''} — Turn4 Driver Profile`,
    description: `Follow ${name}${location ? ` from ${location}` : ''} on Turn4. Race results, standings, and career stats.${driver.bio ? ` ${(driver.bio as string).slice(0, 120)}` : ''}`,
    openGraph: {
      title: `${name}${car ? ` #${car.car_number}` : ''} — Turn4`,
      description: `Follow ${name}'s racing season on Turn4.`,
      images: [{ url: ogImage, width: 1200, height: 630 }],
      type: 'profile',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${name}${car ? ` #${car.car_number}` : ''} — Turn4`,
      description: `Follow ${name}'s racing season on Turn4.`,
      images: [ogImage],
    },
  }
}

function fmtDate(d: string) {
  return new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function posLabel(p: number) {
  if (p === 1) return '1st'
  if (p === 2) return '2nd'
  if (p === 3) return '3rd'
  return `${p}th`
}

export default async function PublicDriverPage({
  params,
}: {
  params: Promise<{ driverId: string }>
}) {
  const { driverId } = await params
  const admin = createAdminClient()

  const { data: driver } = await admin
    .from('drivers')
    .select('id, first_name, last_name, city, state, bio, avatar_url, is_active, profile_id')
    .eq('id', driverId)
    .single()

  if (!driver || !(driver.is_active as boolean)) notFound()

  const isClaimed = !!(driver.profile_id as string | null)

  const [
    primaryCarRes,
    trackHistoryRes,
    standingsRes,
  ] = await Promise.all([
    admin.from('cars').select('car_number, color').eq('driver_id', driverId).eq('is_primary', true).maybeSingle(),
    admin.from('driver_track_history').select('tenant_id, tenants(id, name, slug)').eq('driver_id', driverId),
    admin.from('points_standings').select('position, points_total, wins, starts, tenant_id, tenants(name, slug)').eq('driver_id', driverId),
  ])

  const primaryCar = primaryCarRes.data
  const carColor = (primaryCar?.color as string) ?? '#E8651A'
  const carNumber = (primaryCar?.car_number as string) ?? '?'

  type TrackEntry = { tenant_id: string; tenants: { id: string; name: string; slug: string } | null }
  const tracks = ((trackHistoryRes.data ?? []) as unknown as TrackEntry[]).reduce<{ id: string; name: string; slug: string }[]>((acc, h) => {
    if (h.tenants && !acc.find(t => t.id === h.tenant_id)) {
      acc.push({ id: h.tenant_id, name: h.tenants.name, slug: h.tenants.slug })
    }
    return acc
  }, [])

  const { data: allResults } = await admin
    .from('results')
    .select('id, finishing_position, points_earned, races(id, race_type, race_status, event_id, events(id, name, event_date, tenant_id, tenants(name, slug)))')
    .eq('driver_id', driverId)
    .order('created_at', { ascending: false })
    .limit(50)

  type ResultRow = {
    id: string
    finishing_position: number | null
    points_earned: number | null
    races: {
      id: string
      race_type: string
      race_status: string
      event_id: string
      events: {
        id: string
        name: string
        event_date: string
        tenant_id: string
        tenants: { name: string; slug: string } | null
      } | null
    } | null
  }
  const results = ((allResults ?? []) as unknown as ResultRow[]).filter(r => r.races?.race_type === 'feature' && r.races?.race_status === 'completed')

  const starts = results.length
  const wins = results.filter(r => r.finishing_position === 1).length
  const top5s = results.filter(r => (r.finishing_position ?? 99) <= 5).length
  const top10s = results.filter(r => (r.finishing_position ?? 99) <= 10).length

  // Recent form — last 5 feature results (most recent first)
  const recentForm = results.slice(0, 5).map(r => {
    const pos = r.finishing_position
    if (pos === 1) return { label: 'W', color: '#F5C518', title: '1st Place Win' }
    if (pos != null && pos <= 3) return { label: 'P' + pos, color: '#E8651A', title: `${pos}nd/3rd Place` }
    if (pos != null && pos <= 5) return { label: 'T5', color: '#aaa', title: `${pos}th Place` }
    if (pos != null && pos <= 10) return { label: 'T10', color: '#555', title: `${pos}th Place` }
    if (pos != null) return { label: String(pos), color: '#444', title: `${pos}th Place` }
    return { label: 'DNF', color: '#CC2222', title: 'DNF/DNS' }
  })

  // Streak: count consecutive wins or top-5s from the most recent result
  let winStreak = 0
  let top5Streak = 0
  for (const r of results) {
    if (r.finishing_position === 1) winStreak++
    else break
  }
  for (const r of results) {
    if ((r.finishing_position ?? 99) <= 5) top5Streak++
    else break
  }

  type StandingRow = { position: number | null; points_total: number | null; wins: number | null; starts: number | null; tenant_id: string; tenants: { name: string; slug: string } | null }
  const standings = (standingsRes.data ?? []) as unknown as StandingRow[]

  return (
    <div className="min-h-screen bg-[#1A1A1A] text-white">
      <header className="border-b border-white/[0.05] bg-[#1A1A1A]/90 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-[#E8651A] flex items-center justify-center">
              <span className="text-black font-black text-[10px]">T4</span>
            </div>
            <span className="text-xs font-black text-zinc-400">TURN4</span>
          </a>
          <div className="flex items-center gap-3">
            <NavSearch />
            <a href="/" className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors">← Back</a>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 pb-12">
        <div className="py-8">
          {driver.avatar_url ? (
            <div className="relative w-full h-56 rounded-2xl overflow-hidden mb-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={driver.avatar_url as string} alt={`${driver.first_name} ${driver.last_name}`} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
              <div className="absolute bottom-4 left-4">
                <p className="text-2xl font-black text-white">{driver.first_name as string} {driver.last_name as string}</p>
                {(driver.city || driver.state) && (
                  <p className="text-sm text-zinc-300">{[driver.city, driver.state].filter(Boolean).join(', ')}</p>
                )}
              </div>
              <div className="absolute top-4 right-4">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center text-lg font-black border-2" style={{ color: carColor, borderColor: carColor, background: `${carColor}15` }}>
                  {carNumber}
                </div>
              </div>
            </div>
          ) : (
            <div className="relative rounded-2xl overflow-hidden mb-5" style={{ background: `${carColor}08` }}>
              <div className="h-48 flex items-center justify-center">
                <div className="text-8xl font-black tabular-nums" style={{ color: carColor }}>{carNumber}</div>
              </div>
              <div className="px-5 pb-5">
                <p className="text-2xl font-black text-white">{driver.first_name as string} {driver.last_name as string}</p>
                {(driver.city || driver.state) && (
                  <p className="text-sm text-zinc-400 mt-1">{[driver.city, driver.state].filter(Boolean).join(', ')}</p>
                )}
              </div>
            </div>
          )}
        </div>

        {recentForm.length > 0 && (
          <div className="mb-6">
            <p className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mb-3">Recent Form</p>
            <div className="flex items-center gap-2 flex-wrap">
              {recentForm.map((f, i) => (
                <div
                  key={i}
                  title={f.title}
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-xs font-black border"
                  style={{ color: f.color, borderColor: f.color, background: `${f.color}15` }}
                >
                  {f.label}
                </div>
              ))}
              {winStreak >= 2 && (
                <div className="ml-2 px-2.5 py-1 rounded-full border text-xs font-bold" style={{ color: '#F5C518', borderColor: '#F5C51840', background: '#F5C51810' }}>
                  {winStreak}-race win streak
                </div>
              )}
              {winStreak < 2 && top5Streak >= 3 && (
                <div className="ml-2 px-2.5 py-1 rounded-full border text-xs font-bold" style={{ color: '#E8651A', borderColor: '#E8651A40', background: '#E8651A10' }}>
                  {top5Streak} straight Top 5s
                </div>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-4 gap-3 mb-6">
          {[
            { label: 'Starts', value: starts },
            { label: 'Wins', value: wins, accent: wins > 0 },
            { label: 'Top 5s', value: top5s },
            { label: 'Top 10s', value: top10s },
          ].map(stat => (
            <div key={stat.label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-center">
              <p className={`text-2xl font-black ${stat.accent ? 'text-yellow-400' : 'text-white'}`}>{stat.value}</p>
              <p className="text-[11px] text-zinc-500 mt-1">{stat.label}</p>
            </div>
          ))}
        </div>

        {tracks.length > 0 && (
          <div className="mb-6">
            <p className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mb-3">Tracks</p>
            <div className="flex flex-wrap gap-2">
              {tracks.map(t => (
                <a key={t.id} href={`/${t.slug}`} className="text-xs font-bold px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-300 hover:border-[#E8651A]/50 hover:text-white transition-colors">
                  {t.name}
                </a>
              ))}
            </div>
          </div>
        )}

        {standings.length > 0 && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden mb-6">
            <div className="px-4 py-3 border-b border-zinc-800">
              <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Points Standings</p>
            </div>
            <div className="divide-y divide-zinc-800/60">
              {standings.map((s, i) => (
                <div key={i} className="flex items-center px-4 py-3 gap-3">
                  <span className="font-black text-lg tabular-nums w-6 text-zinc-400">{s.position ?? '—'}</span>
                  <div className="flex-1">
                    {s.tenants && (
                      <a href={`/${s.tenants.slug}`} className="text-sm font-semibold text-white hover:text-[#E8651A] transition-colors">{s.tenants.name}</a>
                    )}
                  </div>
                  <span className="font-black text-white tabular-nums">{(s.points_total ?? 0).toLocaleString()} pts</span>
                  {(s.wins ?? 0) > 0 && <span className="text-xs text-yellow-500">{s.wins}W</span>}
                </div>
              ))}
            </div>
          </div>
        )}

        {driver.bio && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-6">
            <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-3">About</p>
            <p className="text-sm text-zinc-300 leading-relaxed">{driver.bio as string}</p>
          </div>
        )}

        {results.length > 0 && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-zinc-800">
              <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Feature Results</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-800">
                    <th className="text-left px-4 py-2.5 text-[10px] font-bold text-zinc-600 uppercase">Event</th>
                    <th className="text-left px-2 py-2.5 text-[10px] font-bold text-zinc-600 uppercase hidden sm:table-cell">Track</th>
                    <th className="text-right px-4 py-2.5 text-[10px] font-bold text-zinc-600 uppercase">Finish</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {results.slice(0, 15).map(r => {
                    const event = r.races?.events
                    const pos = r.finishing_position
                    return (
                      <tr key={r.id}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-white leading-tight">{event?.name ?? '—'}</p>
                          <p className="text-[11px] text-zinc-500 mt-0.5">{event?.event_date ? fmtDate(event.event_date) : ''}</p>
                        </td>
                        <td className="px-2 py-3 hidden sm:table-cell">
                          {event?.tenants && (
                            <a href={`/${event.tenants.slug}`} className="text-xs text-zinc-400 hover:text-[#E8651A] transition-colors">{event.tenants.name}</a>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className={`font-black text-sm ${pos === 1 ? 'text-yellow-400' : pos != null && pos <= 3 ? 'text-white' : pos != null && pos <= 5 ? 'text-zinc-200' : 'text-zinc-500'}`}>
                            {pos != null ? posLabel(pos) : '—'}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {starts === 0 && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 text-center">
            <p className="text-zinc-500 text-sm">No official feature results yet.</p>
          </div>
        )}
      </main>

      {/* Claim CTA — only for unclaimed profiles */}
      {!isClaimed && (
        <div className="sticky bottom-0 z-30 border-t border-white/[0.08] bg-[#1A1A1A]/95 backdrop-blur-md">
          <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
            <p className="text-sm text-zinc-400">
              <span className="font-bold text-white">Is this you?</span> Claim your Turn4 profile to edit your bio, avatar, and car info.
            </p>
            <a
              href={`/drivers/join?claim=${driverId}`}
              className="flex-shrink-0 text-sm font-black px-4 py-2 rounded-xl text-black transition-all hover:brightness-110"
              style={{ background: '#E8651A' }}
            >
              Claim Profile →
            </a>
          </div>
        </div>
      )}

      <footer className="border-t border-white/[0.05] py-6 px-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <a href="/" className="text-[11px] text-zinc-700 hover:text-zinc-400 transition-colors">
            Powered by <span className="font-bold text-[#E8651A]">Turn4</span>
          </a>
          <a href={`/drivers/compare?a=${driverId}`} className="text-[11px] text-zinc-600 hover:text-[#E8651A] transition-colors font-semibold">
            Head-to-Head →
          </a>
        </div>
      </footer>
    </div>
  )
}
