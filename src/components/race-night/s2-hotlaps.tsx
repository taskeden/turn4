'use client'

import { useTransition, useState, useEffect } from 'react'
import { advanceToHeats, setHotLaps } from '@/app/actions/race-night'
import type { RaceNightData } from './types'

const CONDITIONS = ['Tacky', 'Dry Slick', 'Wet', 'Heavy', 'Dusty'] as const
type Condition = typeof CONDITIONS[number]

interface Props {
  data: RaceNightData
}

function formatElapsed(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function Stage2HotLaps({ data }: Props) {
  const { event, entries, eventClasses, meta } = data

  const [savePending, startSaveTransition] = useTransition()
  const [endPending, startEndTransition] = useTransition()

  const [condition, setCondition] = useState<string>(meta.hotLaps.condition || '')
  const [notes, setNotes] = useState(meta.hotLaps.notes || '')
  const [activeClassId, setActiveClassId] = useState(eventClasses[0]?.id ?? '')
  const [elapsed, setElapsed] = useState(0)
  const [endError, setEndError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState(false)

  // Session timer — counts up from when this component mounts
  useEffect(() => {
    const id = setInterval(() => setElapsed(s => s + 1), 1000)
    return () => clearInterval(id)
  }, [])

  const checkedInEntries = entries.filter(e => {
    const s = e.status as string
    return s === 'checked_in' || s === 'confirmed'
  })

  const activeClassEntries = activeClassId
    ? checkedInEntries.filter(e => e.event_class_id === activeClassId)
    : checkedInEntries

  function handleSave() {
    startSaveTransition(async () => {
      await setHotLaps(event.id, condition, notes)
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 2000)
    })
  }

  function handleEndHotLaps() {
    setEndError(null)
    startEndTransition(async () => {
      const result = await advanceToHeats(event.id, condition, notes)
      if (result?.error) setEndError(result.error)
    })
  }

  return (
    <div className="p-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-black text-white">Hot Laps</h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            {checkedInEntries.length} driver{checkedInEntries.length !== 1 ? 's' : ''} on track
          </p>
        </div>
        {/* Timer */}
        <div className="text-right">
          <div className="text-3xl font-black text-white font-mono tabular-nums">
            {formatElapsed(elapsed)}
          </div>
          <p className="text-[10px] text-zinc-600 font-semibold uppercase tracking-widest mt-0.5">Session Timer</p>
        </div>
      </div>

      {/* Class selector — only shown when multiple classes */}
      {eventClasses.length > 1 && (
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-xl p-5 mb-4">
          <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-3">Class on Track</h2>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setActiveClassId('')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                activeClassId === ''
                  ? 'bg-[#E8651A] text-white'
                  : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white'
              }`}
            >
              All Classes
            </button>
            {eventClasses.map(ec => (
              <button
                key={ec.id}
                onClick={() => setActiveClassId(ec.id)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                  activeClassId === ec.id
                    ? 'bg-[#E8651A] text-white'
                    : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white'
                }`}
              >
                {ec.classes?.name ?? 'Unknown'}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Track condition */}
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-xl p-5 mb-4">
        <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-3">Track Condition</h2>
        <div className="flex gap-2 flex-wrap">
          {CONDITIONS.map(c => (
            <button
              key={c}
              onClick={() => setCondition(c)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                condition === c
                  ? 'bg-[#E8651A] text-white'
                  : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        {condition && (
          <p className="text-xs text-zinc-600 mt-2">Current: <span className="text-zinc-400 font-semibold">{condition}</span></p>
        )}
      </div>

      {/* Notes */}
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-xl p-5 mb-4">
        <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-3">Notes</h2>
        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="Track prep notes, incidents, observations..."
          rows={3}
          className="w-full bg-zinc-800 border border-white/[0.06] rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#E8651A]/40 resize-none"
        />
      </div>

      {/* Save notes button */}
      <button
        onClick={handleSave}
        disabled={savePending}
        className="mb-6 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white font-bold px-5 py-2.5 rounded-xl text-sm transition-colors disabled:opacity-50"
      >
        {savePending ? 'Saving…' : saveSuccess ? '✓ Saved' : 'Save Notes'}
      </button>

      {/* Driver list */}
      {activeClassEntries.length > 0 && (
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-xl overflow-hidden mb-6">
          <div className="px-5 py-3 border-b border-white/[0.06]">
            <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">On Track</h2>
          </div>
          <div className="divide-y divide-white/[0.03]">
            {activeClassEntries.map(entry => (
              <div key={entry.id} className="flex items-center gap-3 px-5 py-2.5">
                <span className="text-zinc-600 font-mono text-xs w-7">{entry.car_number ?? '—'}</span>
                <span className="text-sm text-white">
                  {entry.drivers ? `${entry.drivers.first_name} ${entry.drivers.last_name}` : 'Unknown'}
                </span>
                {meta.pillDraw[entry.id] != null && (
                  <span className="text-xs bg-zinc-800 text-zinc-500 rounded px-1.5 py-0.5 font-mono ml-auto">
                    Pill #{meta.pillDraw[entry.id]}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* End Hot Laps — advance to Heat Lineups */}
      <div className="pt-5 border-t border-white/[0.06]">
        {endError && (
          <p className="text-xs text-red-400 mb-3">{endError}</p>
        )}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-500">
              {condition
                ? `Track condition: ${condition}`
                : 'Set a track condition before ending Hot Laps.'}
            </p>
          </div>
          <button
            onClick={handleEndHotLaps}
            disabled={endPending}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-[#E8651A] hover:bg-[#c0312a] text-white transition-colors disabled:opacity-50"
          >
            {endPending ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Ending…
              </>
            ) : (
              <>End Hot Laps → Heat Lineups</>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
