'use client'

import { useTransition, useState } from 'react'
import { setHotLaps } from '@/app/actions/race-night'
import type { RaceNightData } from './types'

const CONDITIONS = ['dry', 'damp', 'tacky', 'slick', 'wet'] as const

interface Props {
  data: RaceNightData
}

export function Stage2HotLaps({ data }: Props) {
  const { event, entries, meta } = data
  const [pending, startTransition] = useTransition()
  const [condition, setCondition] = useState(meta.hotLaps.condition)
  const [notes, setNotes] = useState(meta.hotLaps.notes)

  const confirmedEntries = entries.filter(e => e.status === 'confirmed')

  function save() {
    startTransition(() => setHotLaps(event.id, condition, notes))
  }

  return (
    <div className="p-6 max-w-3xl">
      <div className="mb-6">
        <h1 className="text-xl font-black text-white">Hot Laps</h1>
        <p className="text-sm text-zinc-500 mt-0.5">{confirmedEntries.length} drivers checked in</p>
      </div>

      {/* Track condition */}
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-xl p-5 mb-4">
        <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-3">Track Condition</h2>
        <div className="flex gap-2 flex-wrap">
          {CONDITIONS.map(c => (
            <button
              key={c}
              onClick={() => setCondition(c)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold capitalize transition-all ${
                condition === c
                  ? 'bg-[#E03A2F] text-white'
                  : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Notes */}
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-xl p-5 mb-4">
        <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-3">Notes</h2>
        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="Track prep notes, incidents, observations..."
          rows={3}
          className="w-full bg-zinc-800 border border-white/[0.06] rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#E03A2F]/40 resize-none"
        />
      </div>

      <button
        onClick={save}
        disabled={pending}
        className="bg-[#E03A2F] hover:bg-[#c0312a] text-white font-bold px-5 py-2.5 rounded-xl text-sm transition-colors disabled:opacity-50"
      >
        {pending ? 'Saving…' : 'Save'}
      </button>

      {/* Driver list — reference */}
      <div className="mt-6 bg-zinc-900/50 border border-white/[0.06] rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-white/[0.06]">
          <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">On Track</h2>
        </div>
        <div className="divide-y divide-white/[0.03]">
          {confirmedEntries.map(entry => (
            <div key={entry.id} className="flex items-center gap-3 px-5 py-2.5">
              <span className="text-zinc-600 font-mono text-xs w-7">{entry.car_number ?? '—'}</span>
              <span className="text-sm text-white">
                {entry.drivers ? `${entry.drivers.first_name} ${entry.drivers.last_name}` : 'Unknown'}
              </span>
              {meta.pillDraw[entry.id] && (
                <span className="text-xs bg-zinc-800 text-zinc-500 rounded px-1.5 py-0.5 font-mono ml-auto">
                  Pill #{meta.pillDraw[entry.id]}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
