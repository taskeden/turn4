'use client'

import { useTransition } from 'react'
import { markEventComplete } from '@/app/actions/race-night'
import { getPositionSuffix } from '@/lib/utils'
import type { RaceNightData } from './types'

interface Props {
  data: RaceNightData
}

export function Stage7Payouts({ data }: Props) {
  const { event, races, eventClasses } = data
  const [pending, startTransition] = useTransition()

  const features = races.filter(r => r.race_type === 'feature')
  const isCompleted = event.status === 'completed'

  // Total purse across all features
  const totalPurse = features.reduce((sum, race) => {
    return sum + (race.results ?? []).reduce((s, r) => s + (r.payout ? Number(r.payout) : 0), 0)
  }, 0)

  return (
    <div className="p-6 max-w-4xl space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-black text-white">Payouts</h1>
          <p className="text-sm text-zinc-500 mt-0.5">Final results and money out</p>
        </div>
        {!isCompleted && (
          <button
            onClick={() => startTransition(() => markEventComplete(event.id))}
            disabled={pending}
            className="bg-green-900/60 hover:bg-green-900 text-green-400 border border-green-900/50 font-bold px-4 py-2 rounded-xl text-sm transition-colors disabled:opacity-50"
          >
            {pending ? 'Closing…' : '✓ Close Race Night'}
          </button>
        )}
        {isCompleted && (
          <span className="text-sm font-bold text-green-400 bg-green-900/30 border border-green-900/40 px-4 py-2 rounded-xl">
            ✓ Event Complete
          </span>
        )}
      </div>

      {/* Summary card */}
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-xl p-5">
        <div className="grid grid-cols-3 gap-6">
          <div>
            <p className="text-xs text-zinc-600 uppercase tracking-widest mb-1">Total Purse</p>
            <p className="text-2xl font-black text-green-400">${totalPurse.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-xs text-zinc-600 uppercase tracking-widest mb-1">Features</p>
            <p className="text-2xl font-black text-white">{features.length}</p>
          </div>
          <div>
            <p className="text-xs text-zinc-600 uppercase tracking-widest mb-1">Classes</p>
            <p className="text-2xl font-black text-white">{eventClasses.length}</p>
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

        return (
          <div key={race.id} className="bg-zinc-900/50 border border-[#22C55E]/20 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#22C55E]/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                <h2 className="text-sm font-black text-white">{className} Feature</h2>
                <span className="text-xs text-zinc-600">{race.scheduled_laps} laps</span>
              </div>
              <span className="text-sm font-black text-green-400">${racePurse.toLocaleString()}</span>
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
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.03]">
                  {results.map(result => {
                    const isWinner = result.finishing_position === 1
                    return (
                      <tr key={result.id} className={isWinner ? 'bg-yellow-950/20' : ''}>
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
                          <span className={`font-semibold ${isWinner ? 'text-yellow-300' : 'text-white'}`}>
                            {result.drivers ? `${result.drivers.first_name} ${result.drivers.last_name}` : 'Unknown'}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          {result.payout ? (
                            <span className="text-green-400 font-bold">${Number(result.payout).toFixed(0)}</span>
                          ) : (
                            <span className="text-zinc-600">—</span>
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
    </div>
  )
}
