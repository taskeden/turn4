'use client'

import { useTransition, useState } from 'react'
import { startRace, setRaceFlag, saveResults, saveWeighIn, buildBMainAndFeature, setStage } from '@/app/actions/race-night'
import { WeighIn } from './weigh-in'
import type { RaceNightData, RaceWithLineupAndResults, WeighInResult } from './types'

interface Props {
  data: RaceNightData
}

interface DraftResult {
  driverId: string
  position: number | null
  laps: number
  status: string
}

export function Stage4HeatResults({ data }: Props) {
  const { event, races, eventClasses, meta } = data
  const [pending, startTransition] = useTransition()
  const [advancePending, startAdvanceTransition] = useTransition()
  const [activeRaceId, setActiveRaceId] = useState<string | null>(null)
  const [draftResults, setDraftResults] = useState<Record<string, DraftResult[]>>({})
  const [buildError, setBuildError] = useState<string | null>(null)
  const [buildConfig, setBuildConfig] = useState<Record<string, { transfers: number; bMainLaps: number; featureLaps: number }>>(() => {
    const init: Record<string, { transfers: number; bMainLaps: number; featureLaps: number }> = {}
    eventClasses.forEach(ec => { init[ec.id] = { transfers: 6, bMainLaps: 10, featureLaps: 20 } })
    return init
  })

  const heats = races
    .filter(r => r.race_type === 'heat')
    .sort((a, b) => {
      const classOrd = (a.event_classes?.classes?.sort_order ?? 0) - (b.event_classes?.classes?.sort_order ?? 0)
      if (classOrd !== 0) return classOrd
      return (a.race_number ?? 0) - (b.race_number ?? 0)
    })

  function initDraft(race: RaceWithLineupAndResults) {
    if (draftResults[race.id]) { setActiveRaceId(race.id); return }
    const lineups = [...(race.lineups ?? [])].sort((a, b) => a.starting_position - b.starting_position)
    const draft: DraftResult[] = lineups.map((l, idx) => ({
      driverId: l.driver_id,
      position: idx + 1,
      laps: race.scheduled_laps ?? 8,
      status: 'confirmed',
    }))
    setDraftResults(prev => ({ ...prev, [race.id]: draft }))
    setActiveRaceId(race.id)
  }

  function updateDraftRow(raceId: string, driverId: string, field: keyof DraftResult, value: string | number | null) {
    setDraftResults(prev => ({
      ...prev,
      [raceId]: prev[raceId].map(r => r.driverId === driverId ? { ...r, [field]: value } : r),
    }))
  }

  function submitResults(raceId: string) {
    const results = draftResults[raceId] ?? []
    startTransition(() => saveResults(event.id, raceId, results).then(() => setActiveRaceId(null)))
  }

  function buildPostHeat(ecId: string) {
    const cfg = buildConfig[ecId]
    setBuildError(null)
    startTransition(async () => {
      const result = await buildBMainAndFeature(event.id, ecId, cfg.transfers, cfg.bMainLaps, cfg.featureLaps)
      if (result.error) setBuildError(result.error)
    })
  }

  function buildWeighInDrivers(race: RaceWithLineupAndResults) {
    const classMinWeight = race.event_classes?.classes?.min_weight ?? null
    return [...(race.results ?? [])]
      .filter(r => r.finishing_position != null)
      .sort((a, b) => (a.finishing_position ?? 99) - (b.finishing_position ?? 99))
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
  }

  // Group heats by class
  const heatsByClass = new Map<string, typeof heats>()
  for (const ec of eventClasses) {
    heatsByClass.set(ec.id, heats.filter(h => h.event_class_id === ec.id))
  }

  return (
    <div className="p-6 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-xl font-black text-white">Heat Results</h1>
        <p className="text-sm text-zinc-500 mt-0.5">Enter finishing order for each heat, then build B-Main and Feature lineups</p>
      </div>

      <div className="space-y-4">
        {heats.map(race => {
          const className = race.event_classes?.classes?.name ?? 'Unknown'
          const isCompleted = race.race_status === 'completed'
          const isLive = race.race_status === 'in_progress'
          const isActive = activeRaceId === race.id
          const results = [...(race.results ?? [])].sort(
            (a, b) => (a.finishing_position ?? 99) - (b.finishing_position ?? 99)
          )
          const savedWeighIn = meta.weighIn?.[race.id]

          return (
            <div
              key={race.id}
              className={`bg-zinc-900/50 border rounded-xl overflow-hidden ${
                isLive ? 'border-yellow-900/50' : isCompleted ? 'border-green-900/30' : 'border-white/[0.06]'
              }`}
            >
              <div className="px-5 py-3 border-b border-white/[0.06] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <h2 className="text-sm font-bold text-white">{className} — Heat {race.race_number}</h2>
                  <span className="text-xs text-zinc-600">{race.scheduled_laps} laps</span>
                </div>
                <div className="flex items-center gap-2">
                  {isLive && (
                    <>
                      <button
                        onClick={() => startTransition(() => setRaceFlag(event.id, race.id, 'red'))}
                        disabled={pending}
                        className="text-xs font-bold px-2 py-1 rounded bg-red-900/60 text-red-400 hover:bg-red-900"
                      >
                        🚩 Red
                      </button>
                      <button
                        onClick={() => startTransition(() => setRaceFlag(event.id, race.id, 'yellow'))}
                        disabled={pending}
                        className="text-xs font-bold px-2 py-1 rounded bg-yellow-900/60 text-yellow-400 hover:bg-yellow-900"
                      >
                        🚨 Caution
                      </button>
                    </>
                  )}
                  {!isCompleted && !isLive && (
                    <button
                      onClick={() => startTransition(() => startRace(event.id, race.id))}
                      disabled={pending}
                      className="text-xs font-bold px-3 py-1.5 rounded-lg bg-green-900/40 text-green-400 hover:bg-green-900/60"
                    >
                      ▶ Start
                    </button>
                  )}
                  {(isLive || isCompleted) && !isActive && (
                    <button
                      onClick={() => initDraft(race)}
                      className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#ff5a1f]/15 text-[#ff5a1f] hover:bg-[#ff5a1f]/25"
                    >
                      {isCompleted ? 'Edit Results' : 'Enter Results'}
                    </button>
                  )}
                  {isCompleted && (
                    <span className="text-xs text-green-400 font-semibold">✓ Done</span>
                  )}
                </div>
              </div>

              {/* Result entry form */}
              {isActive && draftResults[race.id] && (
                <div className="px-5 py-4">
                  <div className="space-y-2 mb-4">
                    {draftResults[race.id].map((row, idx) => {
                      const lineup = race.lineups?.find(l => l.driver_id === row.driverId)
                      const driver = lineup?.drivers
                      return (
                        <div key={row.driverId} className="flex items-center gap-3">
                          <span className="text-zinc-600 text-xs w-4">{idx + 1}.</span>
                          <input
                            type="number"
                            min={1}
                            max={99}
                            value={row.position ?? ''}
                            onChange={e => updateDraftRow(race.id, row.driverId, 'position', e.target.value ? Number(e.target.value) : null)}
                            className="bg-zinc-800 border border-white/[0.06] rounded px-2 py-1 text-xs text-white w-14 text-center"
                            placeholder="Pos"
                          />
                          <span className="text-sm text-white flex-1">
                            {driver ? `${driver.first_name} ${driver.last_name}` : 'Unknown'}
                            <span className="text-zinc-600 ml-2 font-mono text-xs">{lineup?.car_number ?? ''}</span>
                          </span>
                          <input
                            type="number"
                            min={0}
                            value={row.laps}
                            onChange={e => updateDraftRow(race.id, row.driverId, 'laps', Number(e.target.value))}
                            className="bg-zinc-800 border border-white/[0.06] rounded px-2 py-1 text-xs text-white w-14 text-center"
                            placeholder="Laps"
                          />
                          <select
                            value={row.status}
                            onChange={e => updateDraftRow(race.id, row.driverId, 'status', e.target.value)}
                            className="bg-zinc-800 border border-white/[0.06] rounded px-2 py-1 text-xs text-white"
                          >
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
                    <button
                      onClick={() => submitResults(race.id)}
                      disabled={pending}
                      className="bg-[#ff5a1f] hover:bg-[#c0312a] text-white font-bold px-4 py-2 rounded-lg text-sm transition-colors disabled:opacity-50"
                    >
                      {pending ? 'Saving…' : 'Save Results'}
                    </button>
                    <button
                      onClick={() => setActiveRaceId(null)}
                      className="bg-zinc-800 text-zinc-400 hover:text-white font-semibold px-4 py-2 rounded-lg text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Completed results */}
              {isCompleted && !isActive && results.length > 0 && (
                <div className="divide-y divide-white/[0.03]">
                  {results.map(result => (
                    <div key={result.id} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                      <span className={`font-bold w-6 ${result.finishing_position === 1 ? 'text-yellow-400' : 'text-zinc-500'}`}>
                        {result.finishing_position ?? result.status.toUpperCase()}
                      </span>
                      <span className="text-white">
                        {result.drivers ? `${result.drivers.first_name} ${result.drivers.last_name}` : 'Unknown'}
                      </span>
                      <span className="text-zinc-600 text-xs ml-auto">{result.laps_completed} laps</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Weigh-in panel */}
              {isCompleted && !isActive && (
                <div className="px-5 pb-4">
                  <WeighIn
                    raceType="heat"
                    drivers={buildWeighInDrivers(race)}
                    savedResults={savedWeighIn}
                    onSave={(results: WeighInResult[]) => saveWeighIn(event.id, race.id, results)}
                  />
                </div>
              )}

              {/* Not started yet */}
              {race.race_status === 'scheduled' && (
                <div className="px-5 py-4">
                  <div className="space-y-1">
                    {[...(race.lineups ?? [])]
                      .sort((a, b) => a.starting_position - b.starting_position)
                      .map(lineup => (
                        <div key={lineup.id} className="flex items-center gap-3 text-sm">
                          <span className="text-zinc-600 font-mono text-xs w-5">{lineup.starting_position}.</span>
                          <span className="text-zinc-400 font-mono text-xs w-7">{lineup.car_number ?? '—'}</span>
                          <span className="text-zinc-300">
                            {lineup.drivers ? `${lineup.drivers.first_name} ${lineup.drivers.last_name}` : 'Unknown'}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )
        })}

        {heats.length === 0 && (
          <div className="bg-zinc-900/50 border border-white/[0.06] rounded-xl px-5 py-12 text-center">
            <p className="text-zinc-600 text-sm">No heats generated yet. Go back to Heat Lineups.</p>
          </div>
        )}
      </div>

      {/* Per-class: Build B-Main & Feature section */}
      {eventClasses
        .sort((a, b) => (a.classes?.sort_order ?? 0) - (b.classes?.sort_order ?? 0))
        .map(ec => {
          const classHeats = heatsByClass.get(ec.id) ?? []
          if (classHeats.length === 0) return null
          const allComplete = classHeats.every(h => h.race_status === 'completed')
          if (!allComplete) return null

          const featureExists = races.some(r => r.event_class_id === ec.id && r.race_type === 'feature')
          const bMainExists = races.some(r => r.event_class_id === ec.id && r.race_type === 'qualifier')
          const bothExist = featureExists
          const className = ec.classes?.name ?? 'Unknown'
          const cfg = buildConfig[ec.id] ?? { transfers: 6, bMainLaps: 10, featureLaps: 20 }

          if (bothExist) {
            return (
              <div key={ec.id} className="bg-green-950/20 border border-green-900/30 rounded-xl px-5 py-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-green-400 text-lg">✓</span>
                  <div>
                    <p className="text-sm font-bold text-green-400">{className} — B-Main & Feature Built</p>
                    {bMainExists && <p className="text-xs text-zinc-500 mt-0.5">B-Main and Feature lineups are set.</p>}
                    {!bMainExists && <p className="text-xs text-zinc-500 mt-0.5">Feature lineup is set. No B-Main needed.</p>}
                  </div>
                </div>
                <button
                  onClick={() => startAdvanceTransition(() => setStage(event.id, bMainExists ? 'bmain' : 'feature'))}
                  disabled={advancePending}
                  className="flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold bg-[#ff5a1f] hover:bg-[#c0312a] text-white transition-colors disabled:opacity-50"
                >
                  {advancePending ? 'Loading…' : bMainExists ? 'Continue to B-Main →' : 'Continue to Feature →'}
                </button>
              </div>
            )
          }

          return (
            <div key={ec.id} className="mt-6 bg-zinc-900/50 border border-[#ff5a1f]/20 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[#ff5a1f]/10">
                <h2 className="text-sm font-bold text-white">
                  {className} — Build B-Main &amp; Feature
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">All heats complete. Configure lineups for the next rounds.</p>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs text-zinc-400 font-semibold mb-1.5">Transfers per Heat</label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={cfg.transfers}
                      onChange={e => setBuildConfig(prev => ({ ...prev, [ec.id]: { ...cfg, transfers: Number(e.target.value) } }))}
                      className="w-full bg-zinc-800 border border-white/[0.06] rounded-lg px-3 py-2 text-sm text-white"
                    />
                    <p className="text-[10px] text-zinc-600 mt-1">Go directly to Feature</p>
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 font-semibold mb-1.5">B-Main Laps</label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={cfg.bMainLaps}
                      onChange={e => setBuildConfig(prev => ({ ...prev, [ec.id]: { ...cfg, bMainLaps: Number(e.target.value) } }))}
                      className="w-full bg-zinc-800 border border-white/[0.06] rounded-lg px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 font-semibold mb-1.5">Feature Laps</label>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={cfg.featureLaps}
                      onChange={e => setBuildConfig(prev => ({ ...prev, [ec.id]: { ...cfg, featureLaps: Number(e.target.value) } }))}
                      className="w-full bg-zinc-800 border border-white/[0.06] rounded-lg px-3 py-2 text-sm text-white"
                    />
                  </div>
                </div>
                {buildError && (
                  <p className="text-xs text-red-400 bg-red-950/30 border border-red-900/40 rounded-lg px-3 py-2">{buildError}</p>
                )}
                <button
                  onClick={() => buildPostHeat(ec.id)}
                  disabled={pending}
                  className="bg-[#ff5a1f] hover:bg-[#c0312a] text-white font-bold px-5 py-2.5 rounded-lg text-sm transition-colors disabled:opacity-50"
                >
                  {pending ? 'Building…' : 'Build B-Main & Feature Lineups'}
                </button>
              </div>
            </div>
          )
        })}
    </div>
  )
}
