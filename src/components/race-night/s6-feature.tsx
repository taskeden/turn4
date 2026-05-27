'use client'

import { useTransition, useState } from 'react'
import { startRace, setRaceFlag, saveResults, setTechStatus, saveWeighIn, setStage } from '@/app/actions/race-night'
import { getPositionSuffix } from '@/lib/utils'
import { TechChecklist } from './tech-checklist'
import { WeighIn } from './weigh-in'
import { TECH_CHECKLIST } from '@/lib/constants/dirt-oval'
import type { TechCheckItemId } from '@/lib/constants/dirt-oval'
import type { RaceNightData, WeighInResult } from './types'

interface Props {
  data: RaceNightData
}

export function Stage6Feature({ data }: Props) {
  const { event, races, entries, meta } = data
  const [pending, startTransition] = useTransition()
  const [advancePending, startAdvanceTransition] = useTransition()
  const [activeRaceId, setActiveRaceId] = useState<string | null>(null)
  const [draftResults, setDraftResults] = useState<Record<string, {
    driverId: string; position: number | null; laps: number; status: string; payout: number | null
  }[]>>({})
  const [currentLap, setCurrentLap] = useState<Record<string, number>>({})

  const features = races
    .filter(r => r.race_type === 'feature')
    .sort((a, b) => (a.event_classes?.classes?.sort_order ?? 0) - (b.event_classes?.classes?.sort_order ?? 0))

  const confirmedEntries = entries.filter(e => e.status === 'confirmed' || e.status === 'checked_in')

  function initDraft(race: RaceNightData['races'][0]) {
    if (draftResults[race.id]) { setActiveRaceId(race.id); return }
    const lineups = [...(race.lineups ?? [])].sort((a, b) => a.starting_position - b.starting_position)
    const ecPurse = race.event_classes?.purse ?? 0
    const payoutPcts = [0.40, 0.20, 0.12, 0.08, 0.05, 0.03, 0.02, 0.01]
    setDraftResults(prev => ({
      ...prev,
      [race.id]: lineups.map((l, idx) => ({
        driverId: l.driver_id,
        position: idx + 1,
        laps: race.scheduled_laps ?? 20,
        status: 'confirmed',
        payout: ecPurse > 0 && payoutPcts[idx] ? Math.round(ecPurse * payoutPcts[idx]) : null,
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

  async function handleTechSave(entryId: string, state: Record<string, 'pass' | 'fail' | null>) {
    const passed = TECH_CHECKLIST.filter(i => state[i.id] === 'pass').length
    const failed = TECH_CHECKLIST.filter(i => state[i.id] === 'fail').length
    const summary = passed === TECH_CHECKLIST.length ? 'passed' : failed > 0 ? 'failed' : 'pending'
    await setTechStatus(event.id, entryId, summary)
  }

  if (features.length === 0) {
    return (
      <div className="p-6 max-w-4xl">
        <h1 className="text-xl font-black text-white mb-2">Feature</h1>
        <p className="text-sm text-zinc-500">No feature races configured yet. Create them from Heat Results if needed.</p>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-4xl space-y-6">
      <div>
        <h1 className="text-xl font-black text-white">Feature</h1>
        <p className="text-sm text-zinc-500 mt-0.5">The main event</p>
      </div>

      {/* Tech inspection — per driver */}
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-white/[0.06] flex items-center justify-between">
          <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Pre-Feature Tech Inspection</h2>
          <span className="text-xs text-zinc-600">{confirmedEntries.length} drivers</span>
        </div>
        <div className="p-4 space-y-3">
          {confirmedEntries.length === 0 ? (
            <p className="text-sm text-zinc-600 text-center py-4">No confirmed entries.</p>
          ) : (
            confirmedEntries.map(entry => {
              const currentStatus = meta.techStatus[entry.id] ?? 'pending'
              const initialState = currentStatus === 'passed'
                ? Object.fromEntries(TECH_CHECKLIST.map(i => [i.id as TechCheckItemId, 'pass' as const]))
                : {}
              return (
                <TechChecklist
                  key={entry.id}
                  entryId={entry.id}
                  driverName={entry.drivers ? `${entry.drivers.first_name} ${entry.drivers.last_name}` : 'Unknown'}
                  carNumber={entry.car_number}
                  initialState={initialState}
                  onSave={handleTechSave}
                />
              )
            })
          )}
        </div>
      </div>

      {/* Feature races */}
      {features.map(race => {
        const isCompleted = race.race_status === 'completed'
        const isLive = race.race_status === 'in_progress'
        const isRedFlag = race.race_status === 'red_flagged'
        const isActive = activeRaceId === race.id
        const className = race.event_classes?.classes?.name ?? 'Unknown'
        const results = [...(race.results ?? [])].sort(
          (a, b) => (a.finishing_position ?? 99) - (b.finishing_position ?? 99)
        )
        const savedWeighIn = meta.weighIn?.[race.id]
        const classMinWeight = race.event_classes?.classes?.min_weight ?? null

        const weighInDrivers = results
          .filter(r => r.finishing_position != null)
          .map(r => {
            const lineup = race.lineups?.find(l => l.driver_id === r.driver_id)
            return {
              driverId: r.driver_id,
              name: r.drivers ? `${r.drivers.first_name} ${r.drivers.last_name}` : 'Unknown',
              carNumber: lineup?.car_number ?? null,
              finishingPosition: r.finishing_position!,
              classMinWeight,
            }
          })

        return (
          <div
            key={race.id}
            className={`border rounded-xl overflow-hidden ${
              isLive ? 'bg-zinc-900/80 border-[#E8651A]/40' :
              isRedFlag ? 'bg-red-950/20 border-red-900/40' :
              isCompleted ? 'bg-zinc-900/50 border-green-900/30' :
              'bg-zinc-900/50 border-white/[0.06]'
            }`}
          >
            <div className={`px-5 py-4 border-b flex items-center justify-between ${
              isLive ? 'border-[#E8651A]/20' : isRedFlag ? 'border-red-900/30' : 'border-white/[0.06]'
            }`}>
              <div className="flex items-center gap-3">
                <span className="w-2 h-2 rounded-full bg-[#E8651A]" />
                <h2 className="text-base font-black text-white">{className} Feature</h2>
                <span className="text-xs text-zinc-600">{race.scheduled_laps} laps</span>
              </div>
              <div className="flex items-center gap-2">
                {isLive && (
                  <>
                    <span className="text-xs font-bold text-yellow-400 bg-yellow-950/60 border border-yellow-900/40 px-2 py-0.5 rounded animate-pulse">
                      LIVE
                    </span>
                    <button
                      onClick={() => startTransition(() => setRaceFlag(event.id, race.id, 'red'))}
                      disabled={pending}
                      className="text-xs font-bold px-2.5 py-1.5 rounded bg-red-900/60 text-red-400 hover:bg-red-900"
                    >
                      🚩 Red Flag
                    </button>
                    <button
                      onClick={() => startTransition(() => setRaceFlag(event.id, race.id, 'yellow'))}
                      disabled={pending}
                      className="text-xs font-bold px-2.5 py-1.5 rounded bg-yellow-900/60 text-yellow-400 hover:bg-yellow-900"
                    >
                      🚨 Caution
                    </button>
                    <button
                      onClick={() => startTransition(() => setRaceFlag(event.id, race.id, 'green'))}
                      disabled={pending}
                      className="text-xs font-bold px-2.5 py-1.5 rounded bg-green-900/60 text-green-400 hover:bg-green-900"
                    >
                      🟢 Green
                    </button>
                  </>
                )}
                {isRedFlag && (
                  <>
                    <span className="text-xs font-bold text-red-400 bg-red-950/60 border border-red-900/40 px-2 py-0.5 rounded">
                      RED FLAG
                    </span>
                    <button
                      onClick={() => startTransition(() => setRaceFlag(event.id, race.id, 'green'))}
                      disabled={pending}
                      className="text-xs font-bold px-2.5 py-1.5 rounded bg-green-900/60 text-green-400"
                    >
                      🟢 Resume
                    </button>
                  </>
                )}
                {race.race_status === 'scheduled' && (
                  <button
                    onClick={() => startTransition(() => startRace(event.id, race.id))}
                    disabled={pending}
                    className="text-sm font-black px-4 py-2 rounded-lg bg-[#E8651A] text-white hover:bg-[#c0312a]"
                  >
                    ▶ Start Feature
                  </button>
                )}
                {(isLive || isRedFlag || isCompleted) && !isActive && (
                  <button
                    onClick={() => initDraft(race)}
                    className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#E8651A]/15 text-[#E8651A] hover:bg-[#E8651A]/25"
                  >
                    {isCompleted ? 'Edit Results' : 'Enter Results'}
                  </button>
                )}
                {isCompleted && <span className="text-xs text-green-400 font-semibold">✓ Complete</span>}
              </div>
            </div>

            {/* Live lap counter */}
            {isLive && (
              <div className="px-5 py-3 border-b border-[#E8651A]/10 flex items-center gap-4">
                <span className="text-xs text-zinc-500">Current Lap:</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentLap(p => ({ ...p, [race.id]: Math.max(0, (p[race.id] ?? 0) - 1) }))}
                    className="w-7 h-7 rounded bg-zinc-800 text-zinc-400 hover:text-white font-bold"
                  >−</button>
                  <span className="text-2xl font-black text-white w-10 text-center">{currentLap[race.id] ?? 0}</span>
                  <button
                    onClick={() => setCurrentLap(p => ({ ...p, [race.id]: (p[race.id] ?? 0) + 1 }))}
                    className="w-7 h-7 rounded bg-zinc-800 text-zinc-400 hover:text-white font-bold"
                  >+</button>
                </div>
                <span className="text-zinc-600 text-xs">/ {race.scheduled_laps}</span>
              </div>
            )}

            {/* Result entry */}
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
                        </span>
                        <input type="number" min={0} value={row.laps} placeholder="Laps"
                          onChange={e => updateRow(race.id, row.driverId, 'laps', Number(e.target.value))}
                          className="bg-zinc-800 border border-white/[0.06] rounded px-2 py-1 text-xs text-white w-14 text-center" />
                        <input type="number" min={0} value={row.payout ?? ''} placeholder="$"
                          onChange={e => updateRow(race.id, row.driverId, 'payout', e.target.value ? Number(e.target.value) : null)}
                          className="bg-zinc-800 border border-white/[0.06] rounded px-2 py-1 text-xs text-white w-16 text-center" />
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
                    className="bg-[#E8651A] hover:bg-[#c0312a] text-white font-bold px-4 py-2 rounded-lg text-sm disabled:opacity-50">
                    {pending ? 'Saving…' : 'Save Results'}
                  </button>
                  <button onClick={() => setActiveRaceId(null)}
                    className="bg-zinc-800 text-zinc-400 hover:text-white font-semibold px-4 py-2 rounded-lg text-sm">
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Completed results */}
            {isCompleted && !isActive && results.length > 0 && (
              <div className="divide-y divide-white/[0.03]">
                {results.slice(0, 10).map(result => {
                  const isWinner = result.finishing_position === 1
                  return (
                    <div key={result.id} className={`flex items-center gap-3 px-5 py-3 ${isWinner ? 'bg-yellow-950/20' : ''}`}>
                      <span className={`font-black w-8 text-sm ${
                        isWinner ? 'text-yellow-400' :
                        result.finishing_position && result.finishing_position <= 3 ? 'text-white' : 'text-zinc-500'
                      }`}>
                        {result.finishing_position ? getPositionSuffix(result.finishing_position) : result.status.toUpperCase()}
                      </span>
                      <span className={`font-semibold flex-1 ${isWinner ? 'text-yellow-300' : 'text-white'}`}>
                        {result.drivers ? `${result.drivers.first_name} ${result.drivers.last_name}` : 'Unknown'}
                      </span>
                      <span className="text-zinc-600 text-xs">{result.laps_completed} laps</span>
                      {result.payout && (
                        <span className="text-green-400 font-bold text-sm">${Number(result.payout).toFixed(0)}</span>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {/* Weigh-in after feature */}
            {isCompleted && !isActive && (
              <div className="px-5 pb-4">
                <WeighIn
                  raceType="feature"
                  drivers={weighInDrivers}
                  savedResults={savedWeighIn}
                  onSave={(results: WeighInResult[]) => saveWeighIn(event.id, race.id, results)}
                />
              </div>
            )}

            {/* Pre-race lineup */}
            {race.race_status === 'scheduled' && race.lineups && race.lineups.length > 0 && (
              <div className="px-5 py-4 space-y-1">
                {[...(race.lineups ?? [])].sort((a, b) => a.starting_position - b.starting_position).map(l => (
                  <div key={l.id} className="flex items-center gap-3 text-sm">
                    <span className="text-zinc-600 font-mono text-xs w-5">{l.starting_position}.</span>
                    <span className="text-zinc-400 font-mono text-xs w-7">{l.car_number ?? '—'}</span>
                    <span className="text-white">{l.drivers ? `${l.drivers.first_name} ${l.drivers.last_name}` : 'Unknown'}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      })}

      {/* Advance to Payouts */}
      {features.every(r => r.race_status === 'completed') && features.length > 0 && (
        <div className="mt-6 pt-5 border-t border-white/[0.06] flex items-center justify-between">
          <p className="text-xs text-zinc-500">Feature complete. Proceed to payouts and close out.</p>
          <button
            onClick={() => startAdvanceTransition(() => setStage(event.id, 'payouts'))}
            disabled={advancePending}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-[#E8651A] hover:bg-[#c0312a] text-white transition-colors disabled:opacity-50"
          >
            {advancePending ? 'Loading…' : 'Continue to Payouts →'}
          </button>
        </div>
      )}
    </div>
  )
}
