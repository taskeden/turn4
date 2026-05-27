import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { formatDateShort, getPositionSuffix } from '@/lib/utils'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { EventActions } from './event-actions'
import { RegistrationPanel } from './registration-panel'
import { NotifyPanel } from './notify-panel'
import { SummaryCopyCard } from './summary-panel'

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
  const activeTenantId = await getActiveTenantId()

  const [eventResult, entriesResult, racesResult, eventClassesResult, tenantResult] = await Promise.all([
    supabase.from('events').select('*').eq('id', id).single(),
    supabase
      .from('entries')
      .select('*, drivers(first_name, last_name), event_classes(entry_fee, classes(name))')
      .eq('event_id', id)
      .order('created_at'),
    supabase
      .from('races')
      .select('*, results(*, drivers(first_name, last_name)), event_classes(classes(name))')
      .eq('event_id', id)
      .order('created_at'),
    supabase
      .from('event_classes')
      .select('*, classes(id, name, sort_order)')
      .eq('event_id', id)
      .order('created_at'),
    supabase.from('tenants').select('slug, name').eq('id', activeTenantId).single(),
  ])

  if (!eventResult.data) notFound()

  const event = eventResult.data
  const entries = entriesResult.data ?? []
  const races = racesResult.data ?? []
  const eventClasses = eventClassesResult.data ?? []
  const trackSlug = (tenantResult.data?.slug as string | null) ?? ''
  const trackName = (tenantResult.data?.name as string | null) ?? 'Turn4'

  // Build post-race summary text (only for completed events with feature results)
  let summaryText = ''
  const isCompleted = event.status === 'completed'
  if (isCompleted) {
    const features = (races as unknown as {
      race_type: string
      race_status: string
      scheduled_laps: number | null
      results: { finishing_position: number | null; starting_position: number | null; driver_id: string; drivers: { first_name: string; last_name: string } | null; payout: number | null }[]
      event_classes: { classes: { name: string } | { name: string }[] | null } | null
    }[]).filter(r => r.race_type === 'feature' && r.race_status === 'completed')

    if (features.length > 0) {
      const eventDate = (event as { event_date?: string }).event_date
        ? new Date(`${(event as { event_date: string }).event_date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
        : ''

      const lines: string[] = []
      lines.push(`${trackName} — ${event.name}`)
      if (eventDate) lines.push(eventDate)
      lines.push('')

      for (const race of features) {
        const sortedResults = [...race.results].sort((a, b) => (a.finishing_position ?? 99) - (b.finishing_position ?? 99))
        const winner = sortedResults[0]
        const clsRaw = race.event_classes?.classes
        const clsArr = Array.isArray(clsRaw) ? clsRaw : clsRaw ? [clsRaw] : []
        const className = (clsArr[0] as { name: string } | null)?.name ?? null
        const label = className ? `${className} Feature` : 'Feature'

        if (winner?.drivers) {
          const winnerName = `${winner.drivers.first_name} ${winner.drivers.last_name}`
          const laps = race.scheduled_laps ?? ''
          lines.push(`${label}: ${winnerName} takes the win${laps ? ` in ${laps} laps` : ''}.`)
        }

        // Hard charger
        let hcName: string | null = null
        let hcGain = 0
        for (const r of sortedResults) {
          const gain = (r.starting_position ?? 0) - (r.finishing_position ?? 0)
          if (gain > hcGain && r.finishing_position != null && r.finishing_position > 1) {
            hcGain = gain
            hcName = r.drivers ? `${r.drivers.first_name} ${r.drivers.last_name}` : null
          }
        }
        if (hcName && hcGain > 0) {
          lines.push(`Hard Charger: ${hcName} (+${hcGain} positions).`)
        }
      }

      // Championship standings
      const { data: standingsRows } = await supabase
        .from('points_standings')
        .select('position, points_total, points_behind_leader, driver_id, drivers(first_name, last_name)')
        .eq('tenant_id', activeTenantId)
        .order('position', { ascending: true })
        .limit(3)

      if (standingsRows && standingsRows.length > 0) {
        lines.push('')
        lines.push('Championship Standings:')
        for (const s of standingsRows) {
          const dRaw = s.drivers as unknown
          const dArr = Array.isArray(dRaw) ? dRaw : dRaw ? [dRaw] : []
          const d = (dArr[0] ?? null) as { first_name: string; last_name: string } | null
          const name = d ? `${d.first_name} ${d.last_name}` : 'Unknown'
          const pts = s.points_total ?? 0
          const behind = s.points_behind_leader ?? 0
          const pos = s.position ?? '—'
          lines.push(behind > 0
            ? `  ${pos}. ${name} — ${pts} pts (-${behind})`
            : `  ${pos}. ${name} — ${pts} pts`
          )
        }
      }

      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://turn4.live'
      lines.push('')
      lines.push(`Full results: ${siteUrl}/${trackSlug}/results/${id}`)

      summaryText = lines.join('\n')
    }
  }

  // Count entries that have an email in their notes JSON
  const emailCount = entries.filter(e => {
    try {
      const n = JSON.parse((e as { notes?: string }).notes ?? '{}') as Record<string, unknown>
      return typeof n.email === 'string' && n.email.includes('@')
    } catch { return false }
  }).length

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
              {formatDateShort((event as { event_date?: string }).event_date ?? null)}
              <span className="mx-2">·</span>
              {EVENT_TYPE_LABEL[event.event_type] ?? event.event_type.replace(/_/g, ' ')}
              {entries.length > 0 && (
                <><span className="mx-2">·</span>{entries.length} entries</>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <NotifyPanel eventId={event.id} eventName={event.name} emailCount={emailCount} />
            {(event.status === 'open' || event.status === 'in_progress') && (
              <a
                href={`/race-night/${event.id}`}
                className={`flex items-center gap-1.5 text-xs font-bold px-4 py-1.5 rounded-lg transition-colors ${
                  event.status === 'in_progress'
                    ? 'bg-yellow-500 text-black hover:bg-yellow-400'
                    : 'bg-[#E8651A] text-white hover:bg-[#c0312a]'
                }`}
              >
                {event.status === 'in_progress' ? '▶ Continue Race Night' : '▶ Start Race Night'}
              </a>
            )}
            <a href={`/events/${event.id}/settings`} className="text-xs font-bold px-3 py-1.5 rounded-lg bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white transition-colors">
              ⚙ Settings
            </a>
            <span className={`text-xs font-bold px-3 py-1.5 rounded-lg uppercase tracking-wide ${statusColor[event.status] ?? 'bg-zinc-800 text-zinc-400'}`}>
              {statusLabel[event.status] ?? event.status}
            </span>
          </div>
        </div>
      </div>

      {/* Post-race summary — only for completed events with feature results */}
      {isCompleted && summaryText && (
        <SummaryCopyCard
          text={summaryText}
          resultsUrl={`${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://turn4.live'}/${trackSlug}/results/${event.id}`}
        />
      )}

      {/* Action bar */}
      <EventActions
        eventId={event.id}
        eventName={event.name}
        currentStatus={event.status}
        eventClasses={eventClasses as { id: string; classes: { id: string; name: string } | null }[]}
      />

      {/* Registration panel — link, QR, entries with approve/remove */}
      <RegistrationPanel
        eventId={event.id}
        eventSlug={(event as { slug?: string }).slug ?? null}
        trackSlug={trackSlug}
        eventStatus={event.status}
        eventName={event.name}
        entries={entries as Parameters<typeof RegistrationPanel>[0]['entries']}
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

            // Hard charger: most positions gained (starting - finishing), feature only, not P1
            let hardChargerDriverId: string | null = null
            if (isFeature) {
              let maxGain = 0
              for (const r of results as { driver_id?: string; starting_position?: number | null; finishing_position?: number | null }[]) {
                const gain = (r.starting_position ?? 0) - (r.finishing_position ?? 0)
                if (gain > maxGain && r.finishing_position != null && r.starting_position != null && r.finishing_position > 1) {
                  maxGain = gain
                  hardChargerDriverId = r.driver_id ?? null
                }
              }
            }

            return (
              <div
                key={race.id}
                className={`bg-zinc-900/50 border rounded-2xl overflow-hidden ${isFeature ? 'border-[#E8651A]/30' : 'border-white/[0.06]'}`}
              >
                <div className={`px-6 py-4 border-b flex items-center justify-between ${isFeature ? 'border-[#E8651A]/20' : 'border-white/[0.06]'}`}>
                  <div className="flex items-center gap-3">
                    {isFeature && <span className="w-2 h-2 rounded-full bg-[#E8651A]" />}
                    <h2 className={`text-sm font-bold ${isFeature ? 'text-white' : 'text-zinc-300'}`}>
                      {raceLabel}
                      {race.race_number && race.race_number > 1 ? ` ${race.race_number}` : ''}
                    </h2>
                    {race.scheduled_laps && (
                      <span className="text-xs text-zinc-600">{race.scheduled_laps} laps</span>
                    )}
                    {hardChargerDriverId && (() => {
                      const hc = (results as { driver_id?: string; drivers?: { first_name: string; last_name: string } | null }[]).find(r => r.driver_id === hardChargerDriverId)
                      return hc?.drivers ? (
                        <span className="text-[10px] font-black text-[#F5C518] bg-[#F5C518]/10 border border-[#F5C518]/25 px-2 py-0.5 rounded-full">
                          🔥 HC: {hc.drivers.first_name} {hc.drivers.last_name}
                        </span>
                      ) : null
                    })()}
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
                        driver_id?: string
                        finishing_position: number | null
                        laps_completed: number
                        status: string
                        payout: number | null
                        drivers: { first_name: string; last_name: string } | null
                      }) => {
                        const isWinner = result.finishing_position === 1 && isFeature
                        const isHC = isFeature && result.driver_id === hardChargerDriverId
                        return (
                          <tr key={result.id} className={isWinner ? 'bg-yellow-950/20' : isHC ? 'bg-[#F5C518]/5' : ''}>
                            <td className="px-6 py-3">
                              <span className={`font-bold ${isWinner ? 'text-yellow-400' : result.finishing_position && result.finishing_position <= 3 ? 'text-white' : 'text-zinc-500'}`}>
                                {result.finishing_position
                                  ? getPositionSuffix(result.finishing_position)
                                  : result.status.toUpperCase()}
                              </span>
                            </td>
                            <td className="px-6 py-3">
                              <span className={`font-semibold ${isWinner ? 'text-yellow-300' : 'text-white'}`}>
                                {result.drivers ? `${result.drivers.first_name} ${result.drivers.last_name}` : 'Unknown'}
                              </span>
                              {isHC && <span className="ml-2 text-[10px] font-black text-[#F5C518] bg-[#F5C518]/15 px-1.5 py-0.5 rounded uppercase">HC</span>}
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
    </div>
  )
}
