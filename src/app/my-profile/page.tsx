import { createClient, createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { ProfileClient } from './profile-client'

function posLabel(p: number) {
  if (p === 1) return '1st'
  if (p === 2) return '2nd'
  if (p === 3) return '3rd'
  return `${p}th`
}

function fmtDate(d: string) {
  return new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default async function MyProfilePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const admin = createAdminClient()

  // PRIMARY: find driver via drivers.profile_id (original linking method)
  const { data: byProfileId } = await admin
    .from('drivers')
    .select('id')
    .eq('profile_id', user.id)
    .maybeSingle()

  let driverId: string | null = (byProfileId?.id as string) ?? null

  // SECONDARY: check profiles.driver_id (new column from migration 004)
  if (!driverId) {
    const { data: profileRow } = await admin
      .from('profiles')
      .select('id')
      .eq('id', user.id)
      .single()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const driverIdFromProfile = (profileRow as any)?.driver_id as string | null
    driverId = driverIdFromProfile ?? null
  }

  if (!driverId) redirect('/drivers/join')

  const [driverRes, carRes, resultsRes, standingsRes] = await Promise.all([
    admin.from('drivers')
      .select('id, first_name, last_name, city, state, bio, avatar_url, number_graphic_url, profile_color')
      .eq('id', driverId)
      .single(),
    admin.from('cars')
      .select('id, car_number, color, make')
      .eq('driver_id', driverId)
      .eq('is_primary', true)
      .maybeSingle(),
    admin.from('results')
      .select('id, finishing_position, points_earned, races(id, race_type, race_status:status, events(id, name, event_date, tenants(id, name, slug, primary_color)))')
      .eq('driver_id', driverId)
      .order('created_at', { ascending: false })
      .limit(50),
    admin.from('points_standings')
      .select('position, points_total, starts, wins, tenant_id, tenants(id, name, slug, primary_color)')
      .eq('driver_id', driverId),
  ])

  const driver = driverRes.data as {
    id: string; first_name: string; last_name: string
    city: string | null; state: string | null; bio: string | null; avatar_url: string | null
    number_graphic_url: string | null; profile_color: string | null
  } | null

  if (!driver) redirect('/drivers/join')

  const car = carRes.data as { id: string; car_number: string; color: string | null; make: string | null } | null
  const carColor = driver?.profile_color ?? (car?.color as string) ?? '#ff5a1f'
  const carNumber = (car?.car_number as string) || '?'
  const numberGraphic = driver?.number_graphic_url ?? null

  type ResultRow = {
    id: string
    finishing_position: number | null
    points_earned: number | null
    races: {
      id: string; race_type: string; race_status: string
      events: { id: string; name: string; event_date: string; tenants: { id: string; name: string; slug: string; primary_color: string | null } | null } | null
    } | null
  }
  const allResults = (resultsRes.data ?? []) as unknown as ResultRow[]
  const featureResults = allResults.filter(r => r.races?.race_type === 'feature' && r.races?.race_status === 'complete')

  const starts = featureResults.length
  const wins = featureResults.filter(r => r.finishing_position === 1).length
  const top5s = featureResults.filter(r => (r.finishing_position ?? 99) <= 5).length
  const top10s = featureResults.filter(r => (r.finishing_position ?? 99) <= 10).length

  type StandingRow = {
    position: number | null; points_total: number | null; starts: number | null; wins: number | null
    tenants: { id: string; name: string; slug: string; primary_color: string | null } | null
  }
  const standings = (standingsRes.data ?? []) as unknown as StandingRow[]

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://turn4.live'
  const publicUrl = `${siteUrl}/driver/${driverId}`

  return (
    <div className="min-h-screen bg-[#1A1A1A]">

      {/* ── Back to network ── */}
      <div className="max-w-4xl mx-auto px-6 pt-5 pb-0">
        <a
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-600 hover:text-zinc-400 transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
          Turn4 Network
        </a>
      </div>

      {/* ── Hero ── */}
      <div className="relative" style={{ background: `linear-gradient(135deg, ${carColor}15 0%, #1A1A1A 55%)` }}>
        <div className="max-w-4xl mx-auto px-6 pt-10 pb-8">
          <div className="flex flex-col sm:flex-row items-start gap-8">
            {/* Number / photo */}
            <div className="flex-shrink-0">
              {driver.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={driver.avatar_url}
                  alt={`${driver.first_name} ${driver.last_name}`}
                  className="w-32 h-32 rounded-2xl object-cover border-2 border-white/10"
                />
              ) : numberGraphic ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={numberGraphic}
                  alt={`#${carNumber}`}
                  className="w-32 h-32 object-contain drop-shadow-lg"
                />
              ) : (
                <div
                  className="w-32 h-32 rounded-2xl flex items-center justify-center border border-white/10"
                  style={{ background: `${carColor}15` }}
                >
                  <span
                    className="text-6xl font-black tabular-nums leading-none"
                    style={{ color: carColor }}
                  >
                    {carNumber}
                  </span>
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <h1 className="text-3xl sm:text-4xl font-black text-white leading-tight">
                {driver.first_name} {driver.last_name}
              </h1>
              {(driver.city || driver.state) && (
                <p className="text-zinc-400 mt-1 text-sm">
                  {[driver.city, driver.state].filter(Boolean).join(', ')}
                </p>
              )}
              {driver.bio && (
                <p className="text-zinc-500 text-sm mt-3 leading-relaxed max-w-lg">{driver.bio}</p>
              )}
              <div className="flex flex-wrap items-center gap-3 mt-5">
                <a
                  href="/my-profile/edit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#ff5a1f] text-[#ff5a1f] text-sm font-bold rounded-lg hover:bg-[#ff5a1f] hover:text-black transition-colors"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487z" />
                  </svg>
                  Edit Profile
                </a>
                <ProfileClient publicUrl={publicUrl} driverId={driverId} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 pb-16 space-y-8">

        {/* ── Stats ── */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Starts', value: starts },
            { label: 'Wins', value: wins, accent: wins > 0 },
            { label: 'Top 5s', value: top5s },
            { label: 'Top 10s', value: top10s },
          ].map(stat => (
            <div key={stat.label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-center">
              <p className={`text-3xl font-black ${stat.accent ? 'text-yellow-400' : 'text-white'}`}>{stat.value}</p>
              <p className="text-[10px] text-zinc-500 mt-1 font-bold uppercase tracking-widest">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* ── My Kart ── */}
        <div>
          <h2 className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mb-3">My Kart</h2>
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 flex items-center gap-5">
            <div
              className="w-16 h-16 rounded-xl flex items-center justify-center border-2 flex-shrink-0"
              style={{ color: carColor, borderColor: carColor, background: `${carColor}12` }}
            >
              <span className="text-2xl font-black">{carNumber}</span>
            </div>
            <div className="flex-1">
              <p className="text-white font-bold">#{carNumber}</p>
              {car?.make && <p className="text-zinc-400 text-sm mt-0.5">{car.make}</p>}
              <div className="flex items-center gap-2 mt-1">
                <div className="w-3.5 h-3.5 rounded-full border border-zinc-600" style={{ backgroundColor: carColor }} />
                <span className="text-zinc-600 text-xs font-mono">{carColor}</span>
              </div>
            </div>
            <a href="/my-profile/edit#kart" className="text-sm text-[#ff5a1f] hover:text-green-400 transition-colors font-medium flex-shrink-0">
              Edit →
            </a>
          </div>
        </div>

        {/* ── Points Standings ── */}
        <div>
          <h2 className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mb-3">Points Standings</h2>
          {standings.length > 0 ? (
            <div className="space-y-3">
              {standings.map((s, i) => {
                const trackColor = (s.tenants?.primary_color as string) ?? '#ff5a1f'
                return (
                  <div
                    key={i}
                    className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5"
                    style={{ borderLeftColor: trackColor, borderLeftWidth: 3 }}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">
                          {s.tenants?.name ?? 'Track'}
                        </p>
                        <p className="text-3xl font-black text-white">
                          {s.position != null ? posLabel(s.position) : '—'}{' '}
                          <span className="text-base font-semibold text-zinc-500">Place</span>
                        </p>
                        <div className="flex items-center gap-4 mt-2 text-sm">
                          <span className="text-white font-bold">{(s.points_total ?? 0).toLocaleString()} pts</span>
                          <span className="text-zinc-500">{s.starts ?? 0} starts</span>
                          {(s.wins ?? 0) > 0 && <span className="text-yellow-500 font-bold">{s.wins}W</span>}
                        </div>
                      </div>
                      {s.tenants && (
                        <a
                          href={`/${s.tenants.slug}/standings`}
                          className="text-xs text-[#ff5a1f] hover:text-green-400 transition-colors font-medium whitespace-nowrap"
                        >
                          Full Standings →
                        </a>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6 text-center">
              <p className="text-zinc-500 text-sm">Race nights will appear here after your first event.</p>
            </div>
          )}
        </div>

        {/* ── Feature Results ── */}
        <div>
          <h2 className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mb-3">Feature Results</h2>
          {featureResults.length > 0 ? (
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-zinc-800">
                      <th className="text-left px-5 py-3 text-[10px] font-bold text-zinc-600 uppercase tracking-wider">Event</th>
                      <th className="text-left px-3 py-3 text-[10px] font-bold text-zinc-600 uppercase tracking-wider hidden sm:table-cell">Track</th>
                      <th className="text-right px-3 py-3 text-[10px] font-bold text-zinc-600 uppercase tracking-wider">Pts</th>
                      <th className="text-right px-5 py-3 text-[10px] font-bold text-zinc-600 uppercase tracking-wider">Finish</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60">
                    {featureResults.map(r => {
                      const event = r.races?.events
                      const pos = r.finishing_position
                      const posColor =
                        pos === 1 ? 'text-yellow-400' :
                        pos != null && pos <= 3 ? 'text-[#ff5a1f]' :
                        pos != null && pos <= 5 ? 'text-zinc-200' : 'text-zinc-500'
                      return (
                        <tr key={r.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="px-5 py-3">
                            <p className="font-medium text-white leading-tight">{event?.name ?? '—'}</p>
                            <p className="text-[11px] text-zinc-500 mt-0.5">
                              {event?.event_date ? fmtDate(event.event_date) : ''}
                            </p>
                          </td>
                          <td className="px-3 py-3 hidden sm:table-cell">
                            {event?.tenants && (
                              <a href={`/${event.tenants.slug}`} className="text-xs text-zinc-400 hover:text-[#ff5a1f] transition-colors">
                                {event.tenants.name}
                              </a>
                            )}
                          </td>
                          <td className="px-3 py-3 text-right text-zinc-500 text-xs tabular-nums">
                            {r.points_earned ?? '—'}
                          </td>
                          <td className={`px-5 py-3 text-right font-black ${posColor}`}>
                            {pos != null ? posLabel(pos) : '—'}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-8 text-center">
              <p className="text-zinc-500 text-sm mb-1">No feature results yet.</p>
              <p className="text-zinc-600 text-xs">Results appear after your first official race night.</p>
            </div>
          )}
        </div>

        {/* ── Share ── */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
          <h2 className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mb-3">Share My Profile</h2>
          <p className="text-sm text-zinc-400 mb-3">Send your racing profile to friends and family.</p>
          <div className="bg-black rounded-lg px-4 py-2.5 flex items-center gap-3 mb-3">
            <span className="text-zinc-400 text-xs font-mono truncate flex-1">{publicUrl}</span>
          </div>
          <ProfileClient publicUrl={publicUrl} driverId={driverId} shareMode />
        </div>

      </div>
    </div>
  )
}
