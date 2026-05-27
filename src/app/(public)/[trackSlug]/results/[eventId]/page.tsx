import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { formatDateShort, formatLapTime, getPositionSuffix, calculateGap } from '@/lib/utils'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ trackSlug: string; eventId: string }>
}): Promise<Metadata> {
  const { trackSlug, eventId } = await params
  const admin = createAdminClient()
  const { data: event } = await admin
    .from('events')
    .select('name, event_date, tenants(name)')
    .eq('id', eventId)
    .single()
  if (!event) return { title: 'Race Results — Turn4' }
  const tenantRaw = event.tenants as unknown
  const tenantArr = Array.isArray(tenantRaw) ? tenantRaw : tenantRaw ? [tenantRaw] : []
  const tenant = (tenantArr[0] ?? null) as { name: string } | null
  const trackName = tenant?.name ?? 'Turn4'
  const eventName = event.name as string
  const dateStr = event.event_date
    ? new Date(`${event.event_date as string}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    : ''
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://turn4.live'
  const ogImage = `${siteUrl}/api/og/event/${eventId}`
  const title = `${eventName} Results — ${trackName}`
  const description = `Official race results from ${eventName}${dateStr ? ` on ${dateStr}` : ''} at ${trackName}. Powered by Turn4.`
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: ogImage, width: 1200, height: 630 }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  }
}

export default async function PublicResultsPage({
  params,
}: {
  params: Promise<{ trackSlug: string; eventId: string }>
}) {
  const { trackSlug, eventId } = await params
  const supabase = createAdminClient()

  const { data: tenant } = await supabase
    .from('tenants')
    .select('id, name')
    .eq('slug', trackSlug)
    .single()

  if (!tenant) notFound()

  const { data: event } = await supabase
    .from('events')
    .select('*')
    .eq('id', eventId)
    .eq('tenant_id', tenant.id)
    .single()

  if (!event || !event.is_public) notFound()

  const isKartEvent = ['arrive_and_drive', 'rental_session', 'practice_session'].includes(event.event_type)

  const { data: kartSessions } = isKartEvent
    ? await supabase
        .from('kart_sessions')
        .select('*, drivers(first_name, last_name), rental_karts(kart_number)')
        .eq('event_id', eventId)
        .order('best_lap', { ascending: true, nullsFirst: false })
    : { data: null }

  const { data: races } = !isKartEvent
    ? await supabase
        .from('races')
        .select('*, results(*, drivers(first_name, last_name)), event_classes(classes(name))')
        .eq('event_id', eventId)
        .eq('race_status', 'completed')
    : { data: null }

  const sessions = kartSessions ?? []
  const allRaces = races ?? []
  const leaderBestLap = sessions[0]?.best_lap ? Number(sessions[0].best_lap) : null

  return (
    <div className="min-h-screen bg-[#111111] text-white">
      <header className="border-b border-zinc-800">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <a href={`/${trackSlug}`} className="text-sm text-zinc-500 hover:text-zinc-300">
            &larr; {tenant.name}
          </a>
          <div className="flex items-center justify-between mt-1">
            <div>
              <h1 className="text-xl font-bold">{event.name}</h1>
              <p className="text-sm text-zinc-400">{formatDateShort(event.event_date)}</p>
            </div>
            {event.status === 'in_progress' && (
              <span className="flex items-center gap-1.5 text-sm text-yellow-400 font-medium">
                <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
                Live
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        {/* Kart session leaderboard */}
        {isKartEvent && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-800">
              <h2 className="text-base font-semibold">Session Leaderboard</h2>
            </div>
            {sessions.length === 0 ? (
              <div className="px-6 py-10 text-center text-zinc-500 text-sm">No results yet.</div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-800">
                    <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider w-12">Pos</th>
                    <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Driver</th>
                    <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Kart</th>
                    <th className="text-right px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Best Lap</th>
                    <th className="text-right px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Gap</th>
                    <th className="text-right px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Laps</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {sessions.map((session, i) => (
                    <tr key={session.id} className={i === 0 ? 'bg-yellow-950/20' : ''}>
                      <td className="px-6 py-3 font-medium text-zinc-400">{getPositionSuffix(i + 1)}</td>
                      <td className="px-6 py-3 text-white font-medium">
                        {/* @ts-ignore */}
                        {session.drivers ? `${session.drivers.first_name} ${session.drivers.last_name}` : 'Driver'}
                      </td>
                      <td className="px-6 py-3 text-zinc-400">
                        {/* @ts-ignore */}
                        {session.rental_karts ? `#${session.rental_karts.kart_number}` : '—'}
                      </td>
                      <td className="px-6 py-3 text-right font-mono text-zinc-200">
                        {session.best_lap ? formatLapTime(Number(session.best_lap)) : '—'}
                      </td>
                      <td className="px-6 py-3 text-right text-zinc-500 font-mono text-xs">
                        {session.best_lap && leaderBestLap
                          ? calculateGap(leaderBestLap, Number(session.best_lap))
                          : '—'}
                      </td>
                      <td className="px-6 py-3 text-right text-zinc-400">{session.total_laps}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Traditional race results */}
        {!isKartEvent && allRaces.map((race) => {
          // @ts-ignore
          const sortedResults = [...(race.results ?? [])].sort((a, b) => (a.finishing_position ?? 99) - (b.finishing_position ?? 99))
          const isFeature = race.race_type === 'feature'

          // Hard charger: most positions gained (starting_pos - finishing_pos), feature only
          let hardChargerId: string | null = null
          if (isFeature) {
            let maxGain = 0
            for (const r of sortedResults) {
              // @ts-ignore
              const gain = (r.starting_position ?? 0) - (r.finishing_position ?? 0)
              // @ts-ignore
              if (gain > maxGain && r.finishing_position != null && r.starting_position != null && r.finishing_position > 1) {
                maxGain = gain
                // @ts-ignore
                hardChargerId = r.driver_id ?? null
              }
            }
          }

          return (
          <div key={race.id} className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden mb-4">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
              <h2 className="text-base font-semibold capitalize">
                {/* @ts-ignore */}
                {race.event_classes?.classes?.name} — {race.race_type.replace(/_/g, ' ')}
              </h2>
              {hardChargerId && (() => {
                // @ts-ignore
                const hc = sortedResults.find(r => r.driver_id === hardChargerId)
                if (!hc) return null
                return (
                  <span className="text-xs font-bold text-[#F5C518] bg-[#F5C518]/10 border border-[#F5C518]/30 px-2.5 py-1 rounded-full">
                    {/* @ts-ignore */}
                    🔥 HC: {hc.drivers?.first_name} {hc.drivers?.last_name}
                  </span>
                )
              })()}
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-800">
                  <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider w-12">Pos</th>
                  {isFeature && <th className="text-left px-4 py-3 text-xs font-medium text-zinc-600 uppercase tracking-wider w-12">Start</th>}
                  <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Driver</th>
                  <th className="text-right px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Best Lap</th>
                  <th className="text-right px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Laps</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {sortedResults.map((result) => {
                  // @ts-ignore
                  const isHC = result.driver_id === hardChargerId
                  return (
                  // @ts-ignore
                  <tr key={result.id} className={result.finishing_position === 1 ? 'bg-yellow-950/20' : isHC ? 'bg-[#F5C518]/5' : ''}>
                    <td className="px-6 py-3 font-medium text-zinc-400">
                      {/* @ts-ignore */}
                      {result.finishing_position ? getPositionSuffix(result.finishing_position) : '—'}
                    </td>
                    {isFeature && (
                      // @ts-ignore
                      <td className="px-4 py-3 text-zinc-600 text-xs">{result.starting_position ?? '—'}</td>
                    )}
                    <td className="px-6 py-3 text-white font-medium flex items-center gap-2">
                      {/* @ts-ignore */}
                      {result.drivers?.first_name} {result.drivers?.last_name}
                      {isHC && <span className="text-[10px] font-black text-[#F5C518] bg-[#F5C518]/15 px-1.5 py-0.5 rounded uppercase tracking-wide">HC</span>}
                    </td>
                    <td className="px-6 py-3 text-right font-mono text-zinc-300">
                      {/* @ts-ignore */}
                      {result.best_lap ? formatLapTime(Number(result.best_lap)) : '—'}
                    </td>
                    {/* @ts-ignore */}
                    <td className="px-6 py-3 text-right text-zinc-400">{result.laps_completed}</td>
                  </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          )
        })}
      </main>
    </div>
  )
}
