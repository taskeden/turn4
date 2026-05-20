'use client'

import { useState, useTransition } from 'react'
import { WEIGH_IN_RULES } from '@/lib/constants/dirt-oval'
import type { WeighInResult } from './types'

interface WeighInDriver {
  driverId: string
  name: string
  carNumber: string | null
  finishingPosition: number
  classMinWeight: number | null
}

interface Props {
  raceType: 'feature' | 'heat'
  drivers: WeighInDriver[]
  savedResults?: WeighInResult[]
  onSave: (results: WeighInResult[]) => Promise<void>
}

export function WeighIn({ raceType, drivers, savedResults, onSave }: Props) {
  const topN = raceType === 'feature' ? WEIGH_IN_RULES.feature_top_n : WEIGH_IN_RULES.heat_top_n
  const required = drivers.filter(d => d.finishingPosition <= topN)

  const [results, setResults] = useState<Record<string, { weight: string; action: 'dq' | 'protest' | null }>>(
    () => {
      const base = Object.fromEntries(required.map(d => [d.driverId, { weight: '', action: null as 'dq' | 'protest' | null }]))
      if (savedResults) {
        for (const r of savedResults) {
          if (base[r.driverId]) {
            base[r.driverId] = {
              weight: r.weight != null ? String(r.weight) : '',
              action: r.action ?? null,
            }
          }
        }
      }
      return base
    }
  )
  const [pending, startTransition] = useTransition()

  function setWeight(driverId: string, weight: string) {
    setResults(prev => ({ ...prev, [driverId]: { ...prev[driverId], weight } }))
  }

  function setAction(driverId: string, action: 'dq' | 'protest' | null) {
    setResults(prev => ({ ...prev, [driverId]: { ...prev[driverId], action } }))
  }

  function getResult(driver: WeighInDriver): 'pass' | 'fail' | 'pending' {
    const r = results[driver.driverId]
    if (!r?.weight) return 'pending'
    const w = Number(r.weight)
    if (!driver.classMinWeight) return 'pass'
    return w >= driver.classMinWeight ? 'pass' : 'fail'
  }

  function handleSave() {
    const payload: WeighInResult[] = required.map(d => ({
      driverId: d.driverId,
      weight: results[d.driverId]?.weight ? Number(results[d.driverId].weight) : null,
      result: getResult(d),
      action: results[d.driverId]?.action ?? null,
    }))
    startTransition(() => onSave(payload))
  }

  if (required.length === 0) return null

  const hasSaved = savedResults && savedResults.length > 0
  const allPassed = hasSaved && savedResults.every(r => r.result === 'pass')
  const anyFailed = hasSaved && savedResults.some(r => r.result === 'fail')

  return (
    <div className={`border rounded-xl overflow-hidden mt-4 ${
      allPassed ? 'border-green-900/30 bg-green-950/5' :
      anyFailed ? 'border-red-900/30' :
      'border-[#E03A2F]/20 bg-zinc-900/60'
    }`}>
      <div className="px-5 py-3 border-b border-[#E03A2F]/10 flex items-center gap-2">
        <span className="text-lg">⚖️</span>
        <h3 className="text-sm font-bold text-white">Weigh-In</h3>
        <span className="text-xs text-zinc-500 ml-1">Top {topN} to scales</span>
        {allPassed && <span className="ml-auto text-xs font-bold text-green-400">✓ All Clear</span>}
        {anyFailed && <span className="ml-auto text-xs font-bold text-red-400">⚠ Issues Pending</span>}
      </div>

      <div className="divide-y divide-white/[0.04]">
        {required.map(driver => {
          const r = results[driver.driverId]
          const res = getResult(driver)
          const hasWeight = !!r?.weight
          return (
            <div key={driver.driverId} className={`px-5 py-4 ${res === 'fail' ? 'bg-red-950/10' : res === 'pass' && hasWeight ? 'bg-green-950/5' : ''}`}>
              <div className="flex items-center gap-3 mb-3">
                <span className={`text-lg font-black w-6 ${driver.finishingPosition === 1 ? 'text-yellow-400' : 'text-zinc-500'}`}>
                  {driver.finishingPosition}
                </span>
                <span className="text-sm font-semibold text-white flex-1">{driver.name}</span>
                <span className="text-zinc-600 font-mono text-xs">#{driver.carNumber ?? '—'}</span>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    max={999}
                    placeholder="lbs"
                    value={r?.weight ?? ''}
                    onChange={e => setWeight(driver.driverId, e.target.value)}
                    className="bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-1.5 text-sm text-white w-20 text-center focus:outline-none focus:border-[#E03A2F]/40"
                  />
                  {driver.classMinWeight && (
                    <span className="text-xs text-zinc-600">min {driver.classMinWeight} lbs</span>
                  )}
                </div>

                {hasWeight && (
                  <span className={`text-xs font-bold px-2.5 py-1 rounded uppercase tracking-wide ${
                    res === 'pass'
                      ? 'bg-green-900/40 text-green-400 border border-green-900/30'
                      : 'bg-red-900/40 text-red-400 border border-red-900/30'
                  }`}>
                    {res === 'pass' ? '✓ Pass' : '✗ Fail'}
                  </span>
                )}

                {res === 'fail' && (
                  <div className="flex gap-1.5 ml-auto">
                    <button
                      onClick={() => setAction(driver.driverId, r?.action === 'dq' ? null : 'dq')}
                      className={`text-xs font-bold px-2.5 py-1 rounded transition-all ${
                        r?.action === 'dq'
                          ? 'bg-red-900/60 text-red-400 border border-red-900/40'
                          : 'bg-zinc-800/60 text-zinc-500 hover:bg-zinc-800'
                      }`}
                    >
                      DQ
                    </button>
                    <button
                      onClick={() => setAction(driver.driverId, r?.action === 'protest' ? null : 'protest')}
                      className={`text-xs font-bold px-2.5 py-1 rounded transition-all ${
                        r?.action === 'protest'
                          ? 'bg-yellow-900/60 text-yellow-400 border border-yellow-900/40'
                          : 'bg-zinc-800/60 text-zinc-500 hover:bg-zinc-800'
                      }`}
                    >
                      Protest
                    </button>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div className="px-5 py-3 border-t border-white/[0.05] flex justify-end">
        <button
          onClick={handleSave}
          disabled={pending}
          className="text-xs font-bold px-4 py-2 rounded-lg bg-[#E03A2F]/15 text-[#E03A2F] hover:bg-[#E03A2F]/25 disabled:opacity-40 transition-all"
        >
          {pending ? 'Saving…' : 'Save Weigh-In'}
        </button>
      </div>
    </div>
  )
}
