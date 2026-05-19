import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { formatDateShort, formatLapTime, getPositionSuffix } from '@/lib/utils'

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const [eventResult, entriesResult, racesResult, kartSessionsResult] = await Promise.all([
    supabase.from('events').select('*').eq('id', id).single(),
    supabase.from('entries').select('*, drivers(first_name, last_name)').eq('event_id', id),
    supabase.from('races').select('*, results(*, drivers(first_name, last_name))').eq('event_id', id).order('created_at'),
    supabase.from('kart_sessions').select('*, drivers(first_name, last_name), rental_karts(kart_number)').eq('event_id', id).order('started_at'),
  ])

  if (!eventResult.data) notFound()

  const event = eventResult.data
  const entries = entriesResult.data ?? []
  const races = racesResult.data ?? []
  const kartSessions = kartSessionsResult.data ?? []
  const isKartEvent = ['arrive_and_drive', 'rental_session', 'practice_session', 'kart_league'].includes(event.event_type)

  return (
    <div className="p-8 max-w-6xl">
      <div className="mb-6">
        <a href="/dashboard/events" className="text-sm text-zinc-500 hover:text-zinc-300 mb-2 inline-block">
          &larr; Back to Events
        </a>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">{event.name}</h1>
            <p className="text-zinc-400 mt-1">
              {formatDateShort(event.event_date)} &middot; {event.event_type.replace(/_/g, ' ')}
            </p>
          </div>
          <span className={`text-sm font-medium px-3 py-1 rounded-full ${
            event.status === 'open' ? 'bg-green-900/50 text-green-400' :
            event.status === 'in_progress' ? 'bg-yellow-900/50 text-yellow-400' :
            event.status === 'completed' ? 'bg-zinc-700 text-zinc-300' :
            'bg-zinc-800 text-zinc-400'
          }`}>
            {event.status}
          </span>
        </div>
      </div>

      {/* Kart sessions leaderboard */}
      {isKartEvent && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden mb-6">
          <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Live Session</h2>
            <span className="text-xs text-zinc-500">{kartSessions.length} drivers on track</span>
          </div>
          {kartSessions.length === 0 ? (
            <div className="px-6 py-10 text-center text-zinc-500 text-sm">No active sessions.</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-800">
                  <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Pos</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Driver</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Kart</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Best Lap</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Laps</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {kartSessions
                  .sort((a, b) => (a.best_lap ?? 999) - (b.best_lap ?? 999))
                  .map((session, i) => (
                    <tr key={session.id} className={i === 0 ? 'bg-yellow-950/30' : ''}>
                      <td className="px-6 py-3 text-zinc-400 font-medium">{getPositionSuffix(i + 1)}</td>
                      <td className="px-6 py-3 text-white font-medium">
                        {/* @ts-ignore — joined relation */}
                        {session.drivers ? `${session.drivers.first_name} ${session.drivers.last_name}` : 'Unknown'}
                      </td>
                      <td className="px-6 py-3 text-zinc-400">
                        {/* @ts-ignore — joined relation */}
                        {session.rental_karts ? `#${session.rental_karts.kart_number}` : '—'}
                      </td>
                      <td className="px-6 py-3 text-zinc-200 font-mono">
                        {session.best_lap ? formatLapTime(Number(session.best_lap)) : '—'}
                      </td>
                      <td className="px-6 py-3 text-zinc-400">{session.total_laps}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Entries */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">Entries</h2>
          <span className="text-xs text-zinc-500">{entries.length} entered</span>
        </div>
        {entries.length === 0 ? (
          <div className="px-6 py-10 text-center text-zinc-500 text-sm">No entries yet.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800">
                <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Driver</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Car #</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Status</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Waiver</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td className="px-6 py-3 text-white font-medium">
                    {/* @ts-ignore — joined relation */}
                    {entry.drivers ? `${entry.drivers.first_name} ${entry.drivers.last_name}` : 'Unknown'}
                  </td>
                  <td className="px-6 py-3 text-zinc-400">{entry.car_number ?? '—'}</td>
                  <td className="px-6 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      entry.status === 'confirmed' ? 'bg-green-900/50 text-green-400' :
                      entry.status === 'pending' ? 'bg-zinc-700 text-zinc-300' :
                      'bg-red-900/50 text-red-400'
                    }`}>
                      {entry.status}
                    </span>
                  </td>
                  <td className="px-6 py-3">
                    {entry.waiver_signed
                      ? <span className="text-green-400 text-xs">Signed</span>
                      : <span className="text-yellow-400 text-xs">Pending</span>
                    }
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
