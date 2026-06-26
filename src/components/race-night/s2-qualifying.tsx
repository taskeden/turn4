'use client'

import { useTransition, useState } from 'react'
import { saveQualifyingTimes, lockQualifyingAndAdvance } from '@/app/actions/race-night'
import type { RaceNightData } from './types'

interface Props {
  data: RaceNightData
}

export function Stage2Qualifying({ data }: Props) {
  const { event, entries, eventClasses } = data

  const [savePending, startSaveTransition] = useTransition()
  const [lockPending, startLockTransition] = useTransition()
  const [activeClassId, setActiveClassId] = useState(eventClasses[0]?.id ?? '')
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const checkedIn = entries.filter(e => {
    const s = e.status as string
    return s === 'checked_in' || s === 'confirmed'
  })

  // Local edited times keyed by entry id (string for the input, parsed on save)
  const [times, setTimes] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {}
    for (const e of checkedIn) {
      const t = (e as { qualifying_time?: number | null }).qualifying_time
      init[e.id] = t != null ? String(t) : ''
    }
    return init
  })

  const classEntries = activeClassId
    ? checkedIn.filter(e => e.event_class_id === activeClassId)
    : checkedIn

  // Live ranking by entered time (fastest first; blanks sink to the bottom)
  const ranked = [...classEntries].sort((a, b) => {
    const ta = times[a.id] ? parseFloat(times[a.id]) : Infinity
    const tb = times[b.id] ? parseFloat(times[b.id]) : Infinity
    if (isNaN(ta) && isNaN(tb)) return 0
    return (isNaN(ta) ? Infinity : ta) - (isNaN(tb) ? Infinity : tb)
  })
  const rankOf = new Map(ranked.filter(e => times[e.id]).map((e, i) => [e.id, i + 1]))

  const enteredCount = classEntries.filter(e => times[e.id] && !isNaN(parseFloat(times[e.id]))).length

  function buildPayload() {
    return checkedIn.map(e => ({
      entryId: e.id,
      time: times[e.id] && !isNaN(parseFloat(times[e.id])) ? parseFloat(times[e.id]) : null,
    }))
  }

  function handleSave() {
    setError(null)
    startSaveTransition(async () => {
      const res = await saveQualifyingTimes(event.id, buildPayload())
      if (res?.error) { setError(res.error); return }
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 2000)
    })
  }

  function handleLock() {
    setError(null)
    startLockTransition(async () => {
      const res = await saveQualifyingTimes(event.id, buildPayload())
      if (res?.error) { setError(res.error); return }
      const res2 = await lockQualifyingAndAdvance(event.id)
      if (res2?.error) setError(res2.error)
    })
  }

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto">
      <div className="mb-5">
        <h1 className="text-xl font-black text-white">Qualifying</h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Enter each driver&apos;s best lap time — fastest sets the heat order.
        </p>
      </div>

      {eventClasses.length > 1 && (
        <div className="flex gap-2 flex-wrap mb-4">
          {eventClasses.map(ec => (
            <button
              key={ec.id}
              onClick={() => setActiveClassId(ec.id)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                activeClassId === ec.id ? 'bg-[#ff5a1f] text-white' : 'bg-zinc-800 text-zinc-400'
              }`}
            >
              {ec.classes?.name ?? 'Class'}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between mb-2 px-1">
        <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
          {enteredCount} / {classEntries.length} timed
        </span>
        <span className="text-[11px] text-zinc-600">tap a time to edit</span>
      </div>

      <div className="space-y-2">
        {classEntries.length === 0 && (
          <p className="text-zinc-600 text-sm px-1 py-8 text-center">No checked-in drivers in this class.</p>
        )}
        {classEntries.map(entry => {
          const rank = rankOf.get(entry.id)
          return (
            <div
              key={entry.id}
              className="flex items-center gap-3 bg-zinc-900/60 border border-white/[0.06] rounded-xl px-3.5 py-2.5"
            >
              <span
                className={`w-7 h-7 flex items-center justify-center rounded-lg text-xs font-black flex-shrink-0 ${
                  rank ? 'bg-[#ff5a1f]/15 text-[#ff5a1f]' : 'bg-zinc-800 text-zinc-600'
                }`}
              >
                {rank ?? '—'}
              </span>
              <span className="font-mono text-xs text-zinc-500 w-8 flex-shrink-0">{entry.car_number ?? '—'}</span>
              <span className="text-sm text-white flex-1 truncate">
                {entry.drivers ? `${entry.drivers.first_name} ${entry.drivers.last_name}` : 'Unknown'}
              </span>
              <input
                type="number"
                inputMode="decimal"
                step="0.001"
                min="0"
                value={times[entry.id] ?? ''}
                onChange={e => setTimes(prev => ({ ...prev, [entry.id]: e.target.value }))}
                placeholder="0.00"
                className="w-24 bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2.5 text-right text-base text-white font-mono tabular-nums focus:outline-none focus:border-[#ff5a1f]/50 placeholder:text-zinc-600"
              />
            </div>
          )
        })}
      </div>

      {error && <p className="text-xs text-red-400 mt-4">{error}</p>}

      <div className="mt-6 flex items-center gap-3 sticky bottom-3">
        <button
          onClick={handleSave}
          disabled={savePending || lockPending}
          className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold px-4 py-3 rounded-xl text-sm transition-colors disabled:opacity-50"
        >
          {savePending ? 'Saving…' : saveSuccess ? '✓ Saved' : 'Save'}
        </button>
        <button
          onClick={handleLock}
          disabled={lockPending || savePending || enteredCount === 0}
          className="flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-[#ff5a1f] hover:bg-[#c0312a] text-white transition-colors disabled:opacity-40"
        >
          {lockPending ? 'Locking…' : 'Lock Qualifying → Build Heats →'}
        </button>
      </div>
    </div>
  )
}
