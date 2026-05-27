import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { formatDateShort, formatLapTime, getPositionSuffix, calculateGap } from '@/lib/utils'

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
        {!isKartEvent && allRaces.map((race) => (
          <div key={race.id} className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden mb-4">
            <div className="px-6 py-4 border-b border-zinc-800">
              <h2 className="text-base font-semibold capitalize">
                {/* @ts-ignore */}
                {race.event_classes?.classes?.name} — {race.race_type.replace(/_/g, ' ')}
              </h2>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-800">
                  <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider w-12">Pos</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Driver</th>
                  <th className="text-right px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Best Lap</th>
                  <th className="text-right px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Laps</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {/* @ts-ignore */}
                {(race.results ?? [])
                  .sort((a: { finishing_position: number }, b: { finishing_position: number }) => (a.finishing_position ?? 99) - (b.finishing_position ?? 99))
                  .map((result: { id: string; finishing_position: number | null; best_lap: number | null; laps_completed: number; drivers: { first_name: string; last_name: string } }) => (
                    <tr key={result.id} className={result.finishing_position === 1 ? 'bg-yellow-950/20' : ''}>
                      <td className="px-6 py-3 font-medium text-zinc-400">
                        {result.finishing_position ? getPositionSuffix(result.finishing_position) : '—'}
                      </td>
                      <td className="px-6 py-3 text-white font-medium">
                        {result.drivers?.first_name} {result.drivers?.last_name}
                      </td>
                      <td className="px-6 py-3 text-right font-mono text-zinc-300">
                        {result.best_lap ? formatLapTime(Number(result.best_lap)) : '—'}
                      </td>
                      <td className="px-6 py-3 text-right text-zinc-400">{result.laps_completed}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ))}
      </main>
    </div>
  )
}
