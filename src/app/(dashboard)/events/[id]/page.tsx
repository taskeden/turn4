import { createAdminClient } from '@/lib/supabase/server'
// Using admin client throughout — bypasses RLS for server-side reads
import { notFound } from 'next/navigation'
import { formatDateShort, getPositionSuffix } from '@/lib/utils'
import { EventActions } from './event-actions'

const RACE_TYPE_LABEL: Record<string, string> = {
  heat: 'Heat Race',
  feature: 'Feature',
  qualifier: 'B-Main',
  practice: 'Practice / Hot Laps',
}

const EVENT_TYPE_LABEL: Record<string, string> = {
  points_race: 'Points Race',
  test_and_tune: 'Test & Tune',
  practice_session: 'Practice',
  special_event: 'Special Event',
  endurance: 'Endurance',
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = createAdminClient()

  const [eventResult, entriesResult, racesResult, eventClassesResult] = await Promise.all([
    supabase.from('events').select('*').eq('id', id).single(),
    supabase
      .from('entries')
      .select('*, drivers(first_name, last_name)')
      .eq('event_id', id)
      .order('car_number'),
    supabase
      .from('races')
      .select('*, results(*, drivers(first_name, last_name))')
      .eq('event_id', id)
      .order('created_at'),
    supabase
      .from('event_classes')
      .select('*, classes(id, name, sort_order)')
      .eq('event_id', id)
      .order('created_at'),
  ])

  if (!eventResult.data) notFound()

  const event = eventResult.data
  const entries = entriesResult.data ?? []
  const races = racesResult.data ?? []
  const eventClasses = eventClassesResult.data ?? []

  const statusColor: Record<string, string> = {
    open: 'bg-green-950/60 text-green-400 border border-green-900/40',
    in_progress: 'bg-yellow-950/60 text-yellow-400 border border-yellow-900/40',
    completed: 'bg-zinc-800 text-zinc-400',
    cancelled: 'bg-red-950/60 text-red-400 border border-red-900/40',
    draft: 'bg-zinc-800 text-zinc-500',
    published: 'bg-zinc-800 text-zinc-400',
  }

  const statusLabel: Record<string, string> = {
    open: 'Open',
    in_progress: 'Live',
    completed: 'Complete',
    cancelled: 'Cancelled',
    draft: 'Draft',
    published: 'Published',
  }

  return (
    <div className="p-8 max-w-5xl space-y-6">
      {/* Header */}
      <div>
        <a href="/events" className="text-sm text-zinc-500 hover:text-zinc-300 mb-3 inline-block">
          ← Back to Events
        </a>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-white">{event.name}</h1>
            <p className="text-zinc-500 mt-1">
              {formatDateShort(event.event_date)}
              <span className="mx-2">·</span>
              {EVENT_TYPE_LABEL[event.event_type] ?? event.event_type.replace(/_/g, ' ')}
              {entries.length > 0 && (
                <><span className="mx-2">·</span>{entries.length} entries</>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className={`text-xs font-bold px-3 py-1.5 rounded-lg uppercase tracking-wide ${statusColor[event.status] ?? 'bg-zinc-800 text-zinc-400'}`}>
              {statusLabel[event.status] ?? event.status}
            </span>
          </div>
        </div>
      </div>

      {/* Action bar — client component for mutations */}
      <EventActions
        eventId={event.id}
        currentStatus={event.status}
        eventClasses={eventClasses as { id: string; classes: { id: string; name: string } | null }[]}
      />

      {/* Races */}
      {races.length > 0 && (
        <div className="space-y-4">
          {races.map((race) => {
            const results = [...(race.results ?? [])].sort(
              (a: { finishing_position: number | null }, b: { finishing_position: number | null }) =>
                (a.finishing_position ?? 99) - (b.finishing_position ?? 99)
            )
            const raceLabel = RACE_TYPE_LABEL[race.race_type] ?? race.race_type.replace(/_/g, ' ')
            const isFeature = race.race_type === 'feature'

            return (
              <div
                key={race.id}
                className={`bg-zinc-900/50 border rounded-2xl overflow-hidden ${isFeature ? 'border-[#E03A2F]/30' : 'border-white/[0.06]'}`}
              >
                <div className={`px-6 py-4 border-b flex items-center justify-between ${isFeature ? 'border-[#E03A2F]/20' : 'border-white/[0.06]'}`}>
                  <div className="flex items-center gap-3">
                    {isFeature && <span className="w-2 h-2 rounded-full bg-[#E03A2F]" />}
                    <h2 className={`text-sm font-bold ${isFeature ? 'text-white' : 'text-zinc-300'}`}>
                      {raceLabel}
                      {race.race_number && race.race_number > 1 ? ` ${race.race_number}` : ''}
                    </h2>
                    {race.scheduled_laps && (
                      <span className="text-xs text-zinc-600">{race.scheduled_laps} laps</span>
                    )}
                  </div>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded uppercase tracking-wide ${
                    race.race_status === 'completed' ? 'text-zinc-500 bg-zinc-800' :
                    race.race_status === 'in_progress' ? 'text-yellow-400 bg-yellow-950/60 border border-yellow-900/50' :
                    'text-zinc-600 bg-zinc-800/50'
                  }`}>
                    {race.race_status === 'in_progress' ? 'Live' : race.race_status}
                  </span>
                </div>

                {results.length === 0 ? (
                  <div className="px-6 py-8 text-center text-zinc-600 text-sm">No results yet.</div>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/[0.04]">
                        <th className="text-left px-6 py-2.5 text-xs font-medium text-zinc-600 uppercase tracking-wider w-16">Pos</th>
                        <th className="text-left px-6 py-2.5 text-xs font-medium text-zinc-600 uppercase tracking-wider">Driver</th>
                        <th className="text-right px-6 py-2.5 text-xs font-medium text-zinc-600 uppercase tracking-wider">Laps</th>
                        {isFeature && (
                          <th className="text-right px-6 py-2.5 text-xs font-medium text-zinc-600 uppercase tracking-wider">Payout</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.03]">
                      {results.map((result: {
                        id: string
                        finishing_position: number | null
                        laps_completed: number
                        status: string
                        payout: number | null
                        drivers: { first_name: string; last_name: string } | null
                      }) => {
                        const isWinner = result.finishing_position === 1 && isFeature
                        return (
                          <tr key={result.id} className={isWinner ? 'bg-yellow-950/20' : ''}>
                            <td className="px-6 py-3">
                              <span className={`font-bold ${isWinner ? 'text-yellow-400' : result.finishing_position && result.finishing_position <= 3 ? 'text-white' : 'text-zinc-500'}`}>
                                {result.finishing_position
                                  ? getPositionSuffix(result.finishing_position)
                                  : result.status.toUpperCase()}
                              </span>
                            </td>
                            <td className="px-6 py-3">
                              <span className={`font-semibold ${isWinner ? 'text-yellow-300' : 'text-white'}`}>
                                {/* @ts-ignore */}
                                {result.drivers ? `${result.drivers.first_name} ${result.drivers.last_name}` : 'Unknown'}
                              </span>
                            </td>
                            <td className="px-6 py-3 text-right text-zinc-500">{result.laps_completed}</td>
                            {isFeature && (
                              <td className="px-6 py-3 text-right text-green-400 font-semibold">
                                {result.payout ? `$${Number(result.payout).toFixed(0)}` : '—'}
                              </td>
                            )}
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Entries */}
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between">
          <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Entries</h2>
          <span className="text-xs text-zinc-600">{entries.length} registered</span>
        </div>

        {entries.length === 0 ? (
          <div className="px-6 py-10 text-center text-zinc-600 text-sm">
            No entries yet.
            <p className="text-zinc-700 text-xs mt-1">Use the Add Entry button above, or add walk-ups from Race Night.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.04]">
                <th className="text-left px-6 py-2.5 text-xs font-medium text-zinc-600 uppercase tracking-wider">Driver</th>
                <th className="text-left px-6 py-2.5 text-xs font-medium text-zinc-600 uppercase tracking-wider">Car #</th>
                <th className="text-left px-6 py-2.5 text-xs font-medium text-zinc-600 uppercase tracking-wider">Status</th>
                <th className="text-left px-6 py-2.5 text-xs font-medium text-zinc-600 uppercase tracking-wider">Waiver</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.03]">
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td className="px-6 py-3 text-white font-semibold">
                    {/* @ts-ignore */}
                    {entry.drivers ? `${entry.drivers.first_name} ${entry.drivers.last_name}` : 'Unknown'}
                  </td>
                  <td className="px-6 py-3 text-zinc-400 font-mono">{entry.car_number ?? '—'}</td>
                  <td className="px-6 py-3">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded ${
                      entry.status === 'confirmed' ? 'bg-green-950/60 text-green-400 border border-green-900/40' :
                      entry.status === 'pending' ? 'bg-zinc-800 text-zinc-400' :
                      'bg-red-950/60 text-red-400 border border-red-900/40'
                    }`}>
                      {entry.status}
                    </span>
                  </td>
                  <td className="px-6 py-3">
                    {entry.waiver_signed
                      ? <span className="text-green-400 text-xs font-medium">Signed</span>
                      : <span className="text-yellow-500 text-xs font-medium">Pending</span>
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
