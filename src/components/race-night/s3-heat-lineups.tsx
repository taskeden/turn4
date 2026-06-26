'use client'

import { useTransition, useState } from 'react'
import { createHeats, setStage } from '@/app/actions/race-night'
import type { RaceNightData } from './types'

interface Props {
  data: RaceNightData
}

export function Stage3HeatLineups({ data }: Props) {
  const { event, entries, eventClasses, races, meta } = data
  const [pending, startTransition] = useTransition()
  const [advancePending, startAdvanceTransition] = useTransition()

  // Per-class heat count config
  const [heatConfig, setHeatConfig] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {}
    eventClasses.forEach(ec => { init[ec.id] = 2 })
    return init
  })
  const [lapConfig, setLapConfig] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {}
    eventClasses.forEach(ec => { init[ec.id] = ec.laps ?? 8 })
    return init
  })

  const confirmedIds = new Set(entries.filter(e => ['confirmed', 'checked_in'].includes(e.status as string)).map(e => e.id))
  const existingHeatClassIds = new Set(races.filter(r => r.race_type === 'heat').map(r => r.event_class_id))

  function buildHeats(ec: RaceNightData['eventClasses'][0]) {
    const classEntries = entries
      .filter(e => e.event_class_id === ec.id && confirmedIds.has(e.id))
      .map(e => ({
        entryId: e.id,
        // seed straight-up by qualifying rank (1 = fastest); createHeats snake-distributes
        pillNum: ((e as { qualifying_position?: number | null }).qualifying_position) ?? 999,
        driverId: e.driver_id,
        carNumber: e.car_number,
      }))
    if (classEntries.length === 0) return

    const numHeats = heatConfig[ec.id] ?? 2
    const laps = lapConfig[ec.id] ?? 8
    startTransition(() => createHeats(event.id, ec.id, classEntries, numHeats, laps))
  }

  return (
    <div className="p-6 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-xl font-black text-white">Heat Lineups</h1>
        <p className="text-sm text-zinc-500 mt-0.5">Set heat count per class, then generate lineups from pill draw order</p>
      </div>

      <div className="space-y-4">
        {eventClasses
          .sort((a, b) => (a.classes?.sort_order ?? 0) - (b.classes?.sort_order ?? 0))
          .map(ec => {
            const classEntries = entries.filter(e => e.event_class_id === ec.id && confirmedIds.has(e.id))
            const heatsBuilt = existingHeatClassIds.has(ec.id)
            const classRaces = races.filter(r => r.race_type === 'heat' && r.event_class_id === ec.id)
              .sort((a, b) => (a.race_number ?? 0) - (b.race_number ?? 0))
            const className = ec.classes?.name ?? 'Unknown Class'

            return (
              <div key={ec.id} className="bg-zinc-900/50 border border-white/[0.06] rounded-xl overflow-hidden">
                <div className="px-5 py-3 border-b border-white/[0.06] flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <h2 className="text-sm font-bold text-white">{className}</h2>
                    <span className="text-xs text-zinc-600">{classEntries.length} drivers</span>
                  </div>
                  {!heatsBuilt && (
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-zinc-500">Heats:</span>
                        <select
                          value={heatConfig[ec.id] ?? 2}
                          onChange={e => setHeatConfig(prev => ({ ...prev, [ec.id]: Number(e.target.value) }))}
                          className="bg-zinc-800 border border-white/[0.06] rounded px-2 py-1 text-xs text-white"
                        >
                          {[1, 2, 3, 4].map(n => <option key={n} value={n}>{n}</option>)}
                        </select>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-zinc-500">Laps:</span>
                        <input
                          type="number"
                          min={1}
                          max={25}
                          value={lapConfig[ec.id] ?? 8}
                          onChange={e => setLapConfig(prev => ({ ...prev, [ec.id]: Number(e.target.value) }))}
                          className="bg-zinc-800 border border-white/[0.06] rounded px-2 py-1 text-xs text-white w-14"
                        />
                      </div>
                      <button
                        onClick={() => buildHeats(ec)}
                        disabled={pending || classEntries.length === 0}
                        className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#ff5a1f]/15 text-[#ff5a1f] hover:bg-[#ff5a1f]/25 disabled:opacity-40 transition-all"
                      >
                        Generate
                      </button>
                    </div>
                  )}
                  {heatsBuilt && (
                    <span className="text-xs text-green-400 font-semibold">✓ Lineups Set</span>
                  )}
                </div>

                {heatsBuilt ? (
                  <div className="divide-y divide-white/[0.04]">
                    {classRaces.map(race => {
                      const lineups = [...(race.lineups ?? [])].sort(
                        (a, b) => a.starting_position - b.starting_position
                      )
                      return (
                        <div key={race.id} className="px-5 py-3">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">
                            Heat {race.race_number} — {race.scheduled_laps} laps
                          </p>
                          <div className="space-y-1">
                            {lineups.map(lineup => (
                              <div key={lineup.id} className="flex items-center gap-3 text-sm">
                                <span className="text-zinc-600 font-mono w-5 text-xs">{lineup.starting_position}.</span>
                                <span className="text-zinc-400 font-mono text-xs w-7">{lineup.car_number ?? '—'}</span>
                                <span className="text-white">
                                  {lineup.drivers ? `${lineup.drivers.first_name} ${lineup.drivers.last_name}` : 'Unknown'}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="px-5 py-4">
                    {classEntries.length === 0 ? (
                      <p className="text-zinc-600 text-sm">No drivers checked in for this class.</p>
                    ) : (
                      <div className="space-y-1">
                        {classEntries
                          .sort((a, b) => (((a as { qualifying_position?: number | null }).qualifying_position) ?? 999) - (((b as { qualifying_position?: number | null }).qualifying_position) ?? 999))
                          .map(entry => {
                            const qp = (entry as { qualifying_position?: number | null }).qualifying_position
                            return (
                            <div key={entry.id} className="flex items-center gap-3 text-sm">
                              <span className="text-[#ff5a1f] font-mono text-xs w-7" title="Qualifying rank">
                                {qp ? `Q${qp}` : '—'}
                              </span>
                              <span className="text-zinc-400 font-mono text-xs w-7">{entry.car_number ?? '—'}</span>
                              <span className="text-white">
                                {entry.drivers ? `${entry.drivers.first_name} ${entry.drivers.last_name}` : 'Unknown'}
                              </span>
                            </div>
                          )})}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
      </div>

      {/* Advance to Heat Results */}
      {existingHeatClassIds.size > 0 && (
        <div className="mt-6 pt-5 border-t border-white/[0.06] flex items-center justify-between">
          <p className="text-xs text-zinc-500">Lineups set. Start running heats.</p>
          <button
            onClick={() => startAdvanceTransition(() => setStage(event.id, 'heat_results'))}
            disabled={advancePending}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-[#ff5a1f] hover:bg-[#c0312a] text-white transition-colors disabled:opacity-50"
          >
            {advancePending ? 'Loading…' : 'Start Heat Racing →'}
          </button>
        </div>
      )}
    </div>
  )
}
