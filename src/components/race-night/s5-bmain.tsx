'use client'

import { useTransition, useState } from 'react'
import { startRace, saveResults, addBMainTransfers, setStage } from '@/app/actions/race-night'
import type { RaceNightData } from './types'

interface Props {
  data: RaceNightData
}

export function Stage5BMain({ data }: Props) {
  const { event, races, eventClasses } = data
  const [pending, startTransition] = useTransition()
  const [advancePending, startAdvanceTransition] = useTransition()
  const [activeRaceId, setActiveRaceId] = useState<string | null>(null)
  const [draftResults, setDraftResults] = useState<Record<string, { driverId: string; position: number | null; laps: number; status: string }[]>>({})
  const [transferCounts, setTransferCounts] = useState<Record<string, number>>({})
  const [promoteError, setPromoteError] = useState<string | null>(null)

  const bmains = races
    .filter(r => r.race_type === 'qualifier')
    .sort((a, b) => (a.race_number ?? 0) - (b.race_number ?? 0))

  function initDraft(race: RaceNightData['races'][0]) {
    if (draftResults[race.id]) { setActiveRaceId(race.id); return }
    const lineups = [...(race.lineups ?? [])].sort((a, b) => a.starting_position - b.starting_position)
    setDraftResults(prev => ({
      ...prev,
      [race.id]: lineups.map((l, idx) => ({
        driverId: l.driver_id,
        position: idx + 1,
        laps: race.scheduled_laps ?? 10,
        status: 'confirmed',
      })),
    }))
    setActiveRaceId(race.id)
  }

  function updateRow(raceId: string, driverId: string, field: string, value: string | number | null) {
    setDraftResults(prev => ({
      ...prev,
      [raceId]: prev[raceId].map(r => r.driverId === driverId ? { ...r, [field]: value } : r),
    }))
  }

  function submit(raceId: string) {
    startTransition(() => saveResults(event.id, raceId, draftResults[raceId] ?? []).then(() => setActiveRaceId(null)))
  }

  function promoteToFeature(ecId: string, raceId: string) {
    const count = transferCounts[raceId] ?? 4
    setPromoteError(null)
    startTransition(async () => {
      const result = await addBMainTransfers(event.id, ecId, count)
      if (result.error) setPromoteError(result.error)
    })
  }

  if (bmains.length === 0) {
    return (
      <div className="p-6 max-w-4xl">
        <div className="mb-6">
          <h1 className="text-xl font-black text-white">B-Main</h1>
          <p className="text-sm text-zinc-500 mt-0.5">No B-Main races configured for this event.</p>
        </div>
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-xl px-5 py-12 text-center">
          <p className="text-zinc-600 text-sm">B-Main is optional.</p>
          <p className="text-zinc-700 text-xs mt-1">
            If all drivers transferred directly from heats to the feature, skip to Stage 6.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-xl font-black text-white">B-Main</h1>
        <p className="text-sm text-zinc-500 mt-0.5">Last chance to transfer into the feature</p>
      </div>

      <div className="space-y-4">
        {bmains.map(race => {
          const isCompleted = race.race_status === 'completed'
          const isLive = race.race_status === 'in_progress'
          const isActive = activeRaceId === race.id
          const results = [...(race.results ?? [])].sort(
            (a, b) => (a.finishing_position ?? 99) - (b.finishing_position ?? 99)
          )
          const className = race.event_classes?.classes?.name ?? 'Unknown'
          const ecId = race.event_class_id

          // Check if transfers already added to feature
          const featureRace = races.find(r => r.event_class_id === ecId && r.race_type === 'feature')
          const bMainDriverIds = new Set(race.lineups?.map(l => l.driver_id) ?? [])
          const alreadyPromoted = featureRace?.lineups?.some(l => bMainDriverIds.has(l.driver_id)) ?? false

          return (
            <div key={race.id} className={`bg-zinc-900/50 border rounded-xl overflow-hidden ${isLive ? 'border-yellow-900/50' : isCompleted ? 'border-green-900/30' : 'border-white/[0.06]'}`}>
              <div className="px-5 py-3 border-b border-white/[0.06] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <h2 className="text-sm font-bold text-white">{className} B-Main</h2>
                  <span className="text-xs text-zinc-600">{race.scheduled_laps} laps</span>
                </div>
                <div className="flex gap-2">
                  {!isCompleted && !isLive && (
                    <button onClick={() => startTransition(() => startRace(event.id, race.id))} disabled={pending}
                      className="text-xs font-bold px-3 py-1.5 rounded-lg bg-green-900/40 text-green-400 hover:bg-green-900/60">
                      ▶ Start
                    </button>
                  )}
                  {(isLive || isCompleted) && !isActive && (
                    <button onClick={() => initDraft(race)}
                      className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#ff5a1f]/15 text-[#ff5a1f] hover:bg-[#ff5a1f]/25">
                      {isCompleted ? 'Edit Results' : 'Enter Results'}
                    </button>
                  )}
                  {isCompleted && <span className="text-xs text-green-400 font-semibold">✓ Done</span>}
                </div>
              </div>

              {isActive && draftResults[race.id] && (
                <div className="px-5 py-4">
                  <div className="space-y-2 mb-4">
                    {draftResults[race.id].map((row, idx) => {
                      const lineup = race.lineups?.find(l => l.driver_id === row.driverId)
                      const driver = lineup?.drivers
                      return (
                        <div key={row.driverId} className="flex items-center gap-3">
                          <span className="text-zinc-600 text-xs w-4">{idx + 1}.</span>
                          <input type="number" min={1} max={99} value={row.position ?? ''} placeholder="Pos"
                            onChange={e => updateRow(race.id, row.driverId, 'position', e.target.value ? Number(e.target.value) : null)}
                            className="bg-zinc-800 border border-white/[0.06] rounded px-2 py-1 text-xs text-white w-14 text-center" />
                          <span className="text-sm text-white flex-1">
                            {driver ? `${driver.first_name} ${driver.last_name}` : 'Unknown'}
                            <span className="text-zinc-600 ml-2 font-mono text-xs">{lineup?.car_number ?? ''}</span>
                          </span>
                          <input type="number" min={0} value={row.laps} placeholder="Laps"
                            onChange={e => updateRow(race.id, row.driverId, 'laps', Number(e.target.value))}
                            className="bg-zinc-800 border border-white/[0.06] rounded px-2 py-1 text-xs text-white w-14 text-center" />
                          <select value={row.status} onChange={e => updateRow(race.id, row.driverId, 'status', e.target.value)}
                            className="bg-zinc-800 border border-white/[0.06] rounded px-2 py-1 text-xs text-white">
                            <option value="confirmed">Fin</option>
                            <option value="dnf">DNF</option>
                            <option value="dns">DNS</option>
                            <option value="dq">DQ</option>
                          </select>
                        </div>
                      )
                    })}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => submit(race.id)} disabled={pending}
                      className="bg-[#ff5a1f] hover:bg-[#c0312a] text-white font-bold px-4 py-2 rounded-lg text-sm disabled:opacity-50">
                      {pending ? 'Saving…' : 'Save Results'}
                    </button>
                    <button onClick={() => setActiveRaceId(null)}
                      className="bg-zinc-800 text-zinc-400 hover:text-white font-semibold px-4 py-2 rounded-lg text-sm">
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {isCompleted && !isActive && results.length > 0 && (
                <div className="divide-y divide-white/[0.03]">
                  {results.map((result, idx) => (
                    <div key={result.id} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                      <span className={`font-bold w-6 ${result.finishing_position === 1 ? 'text-yellow-400' : 'text-zinc-500'}`}>
                        {result.finishing_position ?? result.status.toUpperCase()}
                      </span>
                      <span className="text-white">
                        {result.drivers ? `${result.drivers.first_name} ${result.drivers.last_name}` : 'Unknown'}
                      </span>
                      {result.finishing_position && result.finishing_position <= (transferCounts[race.id] ?? 4) && (
                        <span className="text-xs text-green-400 font-semibold ml-auto">✓ Transfers</span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Promote to Feature panel */}
              {isCompleted && !isActive && featureRace && !alreadyPromoted && (
                <div className="px-5 py-4 border-t border-white/[0.04] bg-[#111111]/30">
                  <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-3">Add Transfers to Feature</p>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-zinc-500">Transfer top</span>
                      <input
                        type="number"
                        min={1}
                        max={results.length}
                        value={transferCounts[race.id] ?? 4}
                        onChange={e => setTransferCounts(prev => ({ ...prev, [race.id]: Number(e.target.value) }))}
                        className="bg-zinc-800 border border-white/[0.06] rounded px-2 py-1 text-xs text-white w-14 text-center"
                      />
                      <span className="text-xs text-zinc-500">to Feature</span>
                    </div>
                    <button
                      onClick={() => promoteToFeature(ecId, race.id)}
                      disabled={pending}
                      className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#ff5a1f]/15 text-[#ff5a1f] hover:bg-[#ff5a1f]/25 disabled:opacity-40"
                    >
                      {pending ? 'Adding…' : 'Add to Feature Lineup'}
                    </button>
                  </div>
                  {promoteError && <p className="text-xs text-red-400 mt-2">{promoteError}</p>}
                </div>
              )}
              {isCompleted && !isActive && featureRace && alreadyPromoted && (
                <div className="px-5 py-3 border-t border-white/[0.04]">
                  <p className="text-xs text-green-400 font-semibold">✓ B-Main transfers added to Feature</p>
                </div>
              )}

              {race.race_status === 'scheduled' && (
                <div className="px-5 py-4 space-y-1">
                  {[...(race.lineups ?? [])].sort((a, b) => a.starting_position - b.starting_position).map(l => (
                    <div key={l.id} className="flex items-center gap-3 text-sm">
                      <span className="text-zinc-600 font-mono text-xs w-5">{l.starting_position}.</span>
                      <span className="text-zinc-400 font-mono text-xs w-7">{l.car_number ?? '—'}</span>
                      <span className="text-zinc-300">{l.drivers ? `${l.drivers.first_name} ${l.drivers.last_name}` : 'Unknown'}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Advance to Feature */}
      {bmains.every(r => r.race_status === 'completed') && bmains.length > 0 && (
        <div className="mt-6 pt-5 border-t border-white/[0.06] flex items-center justify-between">
          <p className="text-xs text-zinc-500">B-Main complete. Ready for the Feature.</p>
          <button
            onClick={() => startAdvanceTransition(() => setStage(event.id, 'feature'))}
            disabled={advancePending}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-[#ff5a1f] hover:bg-[#c0312a] text-white transition-colors disabled:opacity-50"
          >
            {advancePending ? 'Loading…' : 'Continue to Feature →'}
          </button>
        </div>
      )}
      {bmains.length === 0 && (
        <div className="mt-6 pt-5 border-t border-white/[0.06] flex items-center justify-between">
          <p className="text-xs text-zinc-500">No B-Main. Go directly to the Feature.</p>
          <button
            onClick={() => startAdvanceTransition(() => setStage(event.id, 'feature'))}
            disabled={advancePending}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-[#ff5a1f] hover:bg-[#c0312a] text-white transition-colors disabled:opacity-50"
          >
            {advancePending ? 'Loading…' : 'Skip to Feature →'}
          </button>
        </div>
      )}
    </div>
  )
}
