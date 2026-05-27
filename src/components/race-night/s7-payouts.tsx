'use client'

import { useTransition, useState } from 'react'
import { markEventComplete, togglePayoutPaid } from '@/app/actions/race-night'
import { getPositionSuffix } from '@/lib/utils'
import type { RaceNightData } from './types'

interface Props {
  data: RaceNightData
}

export function Stage7Payouts({ data }: Props) {
  const { event, races, eventClasses } = data
  const [pending, startTransition] = useTransition()
  const [paidMap, setPaidMap] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {}
    for (const race of races) {
      for (const r of race.results ?? []) {
        const result = r as unknown as Record<string, unknown>
        map[result.id as string] = !!(result.payout_paid as boolean)
      }
    }
    return map
  })

  const features = races.filter(r => r.race_type === 'feature')
  const isCompleted = event.status === 'completed'

  const allResults = features.flatMap(r => r.results ?? [])
  const totalPurse = allResults.reduce((s, r) => s + (r.payout ? Number(r.payout) : 0), 0)
  const paidCount = allResults.filter(r => paidMap[r.id]).length
  const paidTotal = allResults
    .filter(r => paidMap[r.id])
    .reduce((s, r) => s + (r.payout ? Number(r.payout) : 0), 0)

  function handleTogglePaid(resultId: string, currentPaid: boolean) {
    const next = !currentPaid
    setPaidMap(prev => ({ ...prev, [resultId]: next }))
    startTransition(async () => { await togglePayoutPaid(resultId, next, event.id) })
  }

  return (
    <div className="p-6 max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-black text-white">Payouts</h1>
          <p className="text-sm text-zinc-500 mt-0.5">Mark drivers paid as you hand out the money</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => window.print()}
            className="text-xs font-bold px-3 py-2 rounded-xl bg-zinc-800 text-zinc-300 hover:bg-zinc-700 transition-colors"
          >
            Print Sheet
          </button>
          {!isCompleted ? (
            <button
              onClick={() => startTransition(() => markEventComplete(event.id))}
              disabled={pending}
              className="bg-green-900/60 hover:bg-green-900 text-green-400 border border-green-900/50 font-bold px-4 py-2 rounded-xl text-sm transition-colors disabled:opacity-50"
            >
              {pending ? 'Closing…' : '✓ Close Race Night'}
            </button>
          ) : (
            <span className="text-sm font-bold text-green-400 bg-green-900/30 border border-green-900/40 px-4 py-2 rounded-xl">
              ✓ Complete
            </span>
          )}
        </div>
      </div>

      {/* Summary */}
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-xl p-5">
        <div className="grid grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-zinc-600 uppercase tracking-widest mb-1">Total Purse</p>
            <p className="text-2xl font-black text-green-400">${totalPurse.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-xs text-zinc-600 uppercase tracking-widest mb-1">Paid Out</p>
            <p className="text-2xl font-black text-white">${paidTotal.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-xs text-zinc-600 uppercase tracking-widest mb-1">Remaining</p>
            <p className="text-2xl font-black text-yellow-400">${(totalPurse - paidTotal).toLocaleString()}</p>
          </div>
          <div>
            <p className="text-xs text-zinc-600 uppercase tracking-widest mb-1">Drivers Paid</p>
            <p className="text-2xl font-black text-white">{paidCount} / {allResults.filter(r => r.payout && Number(r.payout) > 0).length}</p>
          </div>
        </div>
      </div>

      {/* Per-feature payout tables */}
      {features.map(race => {
        const results = [...(race.results ?? [])].sort(
          (a, b) => (a.finishing_position ?? 99) - (b.finishing_position ?? 99)
        )
        const className = race.event_classes?.classes?.name ?? 'Unknown'
        const racePurse = results.reduce((s, r) => s + (r.payout ? Number(r.payout) : 0), 0)
        const racePaid = results
          .filter(r => paidMap[r.id])
          .reduce((s, r) => s + (r.payout ? Number(r.payout) : 0), 0)

        return (
          <div key={race.id} className="bg-zinc-900/50 border border-[#E8651A]/20 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E8651A]/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="w-2 h-2 rounded-full bg-[#E8651A]" />
                <h2 className="text-sm font-black text-white">{className} Feature</h2>
                {race.scheduled_laps && (
                  <span className="text-xs text-zinc-600">{race.scheduled_laps} laps</span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-zinc-500">
                  ${racePaid.toLocaleString()} / ${racePurse.toLocaleString()} paid
                </span>
              </div>
            </div>

            {results.length === 0 ? (
              <div className="px-5 py-8 text-center text-zinc-600 text-sm">No results entered.</div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/[0.04]">
                    <th className="text-left px-5 py-2 text-xs text-zinc-600 font-semibold uppercase tracking-widest w-16">Pos</th>
                    <th className="text-left px-5 py-2 text-xs text-zinc-600 font-semibold uppercase tracking-widest">Driver</th>
                    <th className="text-right px-5 py-2 text-xs text-zinc-600 font-semibold uppercase tracking-widest">Payout</th>
                    <th className="text-right px-5 py-2 text-xs text-zinc-600 font-semibold uppercase tracking-widest w-20">Paid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.03]">
                  {results.map(result => {
                    const resultId = result.id
                    const isPaid = paidMap[resultId] ?? false
                    const isWinner = result.finishing_position === 1
                    const hasPayout = result.payout && Number(result.payout) > 0
                    return (
                      <tr key={resultId} className={isPaid ? 'opacity-60' : isWinner ? 'bg-yellow-950/20' : ''}>
                        <td className="px-5 py-3">
                          <span className={`font-black ${
                            isWinner ? 'text-yellow-400' :
                            result.finishing_position && result.finishing_position <= 3 ? 'text-white' : 'text-zinc-500'
                          }`}>
                            {result.finishing_position
                              ? getPositionSuffix(result.finishing_position)
                              : result.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <span className={`font-semibold ${isPaid ? 'line-through text-zinc-500' : isWinner ? 'text-yellow-300' : 'text-white'}`}>
                            {result.drivers ? `${result.drivers.first_name} ${result.drivers.last_name}` : 'Unknown'}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          {hasPayout ? (
                            <span className={`font-bold ${isPaid ? 'text-zinc-600' : 'text-green-400'}`}>
                              ${Number(result.payout).toFixed(0)}
                            </span>
                          ) : (
                            <span className="text-zinc-700">—</span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-right">
                          {hasPayout ? (
                            <button
                              onClick={() => handleTogglePaid(resultId, isPaid)}
                              disabled={pending}
                              className={`w-8 h-5 rounded-full transition-colors relative flex-shrink-0 inline-flex ${
                                isPaid ? 'bg-green-600' : 'bg-zinc-700'
                              } disabled:opacity-50`}
                              title={isPaid ? 'Mark unpaid' : 'Mark paid'}
                            >
                              <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                                isPaid ? 'translate-x-3.5' : 'translate-x-0.5'
                              }`} />
                            </button>
                          ) : (
                            <span className="text-zinc-700 text-xs">—</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        )
      })}

      {features.length === 0 && (
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-xl px-5 py-12 text-center">
          <p className="text-zinc-600 text-sm">No feature results yet.</p>
        </div>
      )}

      {isCompleted && (
        <div className="bg-green-950/30 border border-green-900/30 rounded-xl px-5 py-4 text-center">
          <p className="text-green-400 text-sm font-bold">Race night closed — standings updated automatically.</p>
        </div>
      )}
    </div>
  )
}
