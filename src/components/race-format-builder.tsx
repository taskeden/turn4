'use client'

import { useRef, useState } from 'react'
import type { RaceFormat, RaceSession } from '@/lib/race-format'

interface Props {
  value: RaceFormat
  onChange: (v: RaceFormat) => void
  accentColor?: string
}

const QUALIFYING_METHODS = [
  { value: 'pill_draw',    label: 'Pill Draw (most common)' },
  { value: 'time_trials',  label: 'Time Trials / Timed Hot Laps' },
  { value: 'points_order', label: 'Points Order' },
  { value: 'random_draw',  label: 'Random Draw' },
  { value: 'owner_points', label: 'Owner Points' },
  { value: 'prev_results', label: 'Previous Race Results' },
]

// Feature is always required — name/duration still editable
const LOCKED_TYPES = new Set(['feature'])

export function RaceFormatBuilder({ value, onChange, accentColor = '#ff5a1f' }: Props) {
  const dragIdx = useRef<number | null>(null)
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null)
  const [showCustomForm, setShowCustomForm] = useState(false)
  const [customName, setCustomName] = useState('')

  const sessions = [...value.sessions].sort((a, b) => a.sort_order - b.sort_order)

  function patch(id: string, updates: Partial<RaceSession>) {
    const updated = sessions.map(s => s.id === id ? { ...s, ...updates } : s)
    onChange({ ...value, sessions: updated })
  }

  function addCustom() {
    if (!customName.trim()) return
    const id = `custom_${Date.now()}`
    const maxOrder = Math.max(...sessions.map(s => s.sort_order), 0)
    const s: RaceSession = {
      id,
      name: customName.trim(),
      type: 'custom',
      enabled: true,
      duration_type: 'laps',
      duration: 10,
      sort_order: maxOrder + 1,
    }
    onChange({ ...value, sessions: [...value.sessions, s] })
    setCustomName('')
    setShowCustomForm(false)
  }

  function removeSession(id: string) {
    onChange({ ...value, sessions: value.sessions.filter(s => s.id !== id) })
  }

  function handleDragStart(e: React.DragEvent, idx: number) {
    dragIdx.current = idx
    e.dataTransfer.effectAllowed = 'move'
  }

  function handleDragEnd() {
    dragIdx.current = null
    setDragOverIdx(null)
  }

  function handleDragOver(e: React.DragEvent, idx: number) {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDragOverIdx(idx)
  }

  function handleDrop(e: React.DragEvent, idx: number) {
    e.preventDefault()
    if (dragIdx.current === null || dragIdx.current === idx) {
      setDragOverIdx(null)
      return
    }
    const reordered = [...sessions]
    const [moved] = reordered.splice(dragIdx.current, 1)
    reordered.splice(idx, 0, moved)
    onChange({ ...value, sessions: reordered.map((s, i) => ({ ...s, sort_order: i + 1 })) })
    dragIdx.current = null
    setDragOverIdx(null)
  }

  return (
    <div className="space-y-5">
      {/* Session list */}
      <div>
        <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-1">Race Night Sessions</p>
        <p className="text-xs text-zinc-600 mb-3">Drag to reorder. Click the name to rename.</p>

        <div className="space-y-1">
          {sessions.map((s, idx) => {
            const isLocked = LOCKED_TYPES.has(s.type)
            const isCustom = s.type === 'custom'
            const isOver = dragOverIdx === idx

            return (
              <div
                key={s.id}
                onDragOver={e => handleDragOver(e, idx)}
                onDrop={e => handleDrop(e, idx)}
                className={`bg-zinc-900 border rounded-xl transition-all duration-100 ${isOver ? 'border-[#ff5a1f]/60 shadow-[0_0_0_1px_rgba(232,101,26,0.3)]' : 'border-white/[0.06]'}`}
              >
                {/* Top row */}
                <div className="flex items-center gap-2.5 px-3 py-3">
                  {/* Drag handle */}
                  <div
                    draggable
                    onDragStart={e => handleDragStart(e, idx)}
                    onDragEnd={handleDragEnd}
                    className="cursor-grab active:cursor-grabbing text-zinc-700 hover:text-zinc-400 flex-shrink-0 touch-none"
                    title="Drag to reorder"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                      <circle cx="9" cy="5" r="1.5"/><circle cx="15" cy="5" r="1.5"/>
                      <circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/>
                      <circle cx="9" cy="19" r="1.5"/><circle cx="15" cy="19" r="1.5"/>
                    </svg>
                  </div>

                  {/* Enable toggle */}
                  {isLocked ? (
                    <div
                      className="w-5 h-5 rounded flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: accentColor }}
                    >
                      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                      </svg>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => patch(s.id, { enabled: !s.enabled })}
                      className={`w-5 h-5 rounded flex items-center justify-center flex-shrink-0 border transition-all cursor-pointer ${
                        s.enabled ? 'border-transparent' : 'border-white/20 bg-transparent'
                      }`}
                      style={s.enabled ? { backgroundColor: accentColor } : {}}
                    >
                      {s.enabled && (
                        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                        </svg>
                      )}
                    </button>
                  )}

                  {/* Name input */}
                  <input
                    type="text"
                    value={s.name}
                    onChange={e => patch(s.id, { name: e.target.value })}
                    className={`flex-1 bg-transparent border-none outline-none text-sm font-semibold min-w-0 ${
                      s.enabled ? 'text-white' : 'text-zinc-500'
                    }`}
                    placeholder="Session name"
                  />

                  {isLocked ? (
                    <span className="text-[10px] text-zinc-700 font-bold uppercase tracking-wider flex-shrink-0">Required</span>
                  ) : isCustom ? (
                    <button
                      type="button"
                      onClick={() => removeSession(s.id)}
                      className="text-zinc-700 hover:text-red-400 transition-colors flex-shrink-0"
                      title="Remove session"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  ) : null}
                </div>

                {/* Duration row (when enabled) */}
                {s.enabled && (
                  <div className="flex items-center gap-3 px-11 pb-3">
                    {/* Laps / Mins toggle */}
                    <div className="flex rounded-lg border border-white/[0.08] overflow-hidden">
                      {(['laps', 'minutes'] as const).map(dt => (
                        <button
                          key={dt}
                          type="button"
                          onClick={() => patch(s.id, { duration_type: dt })}
                          className={`px-3 py-1.5 text-xs font-bold transition-all ${
                            s.duration_type === dt ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
                          }`}
                          style={s.duration_type === dt ? { backgroundColor: accentColor } : {}}
                        >
                          {dt === 'laps' ? 'Laps' : 'Mins'}
                        </button>
                      ))}
                    </div>

                    {/* Duration value */}
                    <input
                      type="number"
                      min={1}
                      max={s.duration_type === 'laps' ? 100 : 60}
                      value={s.duration}
                      onChange={e => {
                        const v = parseInt(e.target.value, 10)
                        if (!isNaN(v) && v >= 1) patch(s.id, { duration: v })
                      }}
                      className="w-16 bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-1.5 text-sm text-white text-center font-bold focus:outline-none focus:border-white/20 tabular-nums"
                    />

                    <span className="text-xs text-zinc-600">
                      {s.duration_type === 'laps' ? 'laps' : 'min'}
                    </span>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Add custom session */}
        {showCustomForm ? (
          <div className="mt-2 flex items-center gap-2">
            <input
              type="text"
              value={customName}
              onChange={e => setCustomName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addCustom()}
              placeholder="Session name — e.g. Trophy Dash, Powder Puff"
              autoFocus
              className="flex-1 bg-zinc-900 border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/20"
            />
            <button
              type="button"
              onClick={addCustom}
              className="px-4 py-2.5 text-sm font-bold text-white rounded-xl flex-shrink-0"
              style={{ backgroundColor: accentColor }}
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => { setShowCustomForm(false); setCustomName('') }}
              className="px-3 py-2.5 text-sm text-zinc-500 hover:text-white transition-colors"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowCustomForm(true)}
            className="mt-2 w-full border border-dashed border-white/[0.07] hover:border-white/20 rounded-xl py-3 text-zinc-500 hover:text-zinc-300 text-sm transition-colors flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Add Custom Session
          </button>
        )}
      </div>

      {/* Max transfer to feature */}
      <div className="flex items-center justify-between bg-zinc-900 border border-white/[0.06] rounded-xl px-4 py-3.5">
        <div>
          <p className="text-sm font-semibold text-white">Max Transfer to Feature</p>
          <p className="text-xs text-zinc-500 mt-0.5">Maximum drivers that transfer from heats / B-main to the feature.</p>
        </div>
        <input
          type="number"
          min={1}
          max={30}
          value={value.max_transfer_to_feature}
          onChange={e => {
            const v = parseInt(e.target.value, 10)
            if (!isNaN(v) && v >= 1) onChange({ ...value, max_transfer_to_feature: v })
          }}
          className="w-16 bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-1.5 text-sm text-white text-center font-bold focus:outline-none tabular-nums ml-4 flex-shrink-0"
        />
      </div>

      {/* Qualifying method */}
      <div>
        <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">Qualifying / Starting Order Method</p>
        <select
          value={value.qualifying_method}
          onChange={e => onChange({ ...value, qualifying_method: e.target.value })}
          className="w-full bg-zinc-900 border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-white/20"
        >
          {QUALIFYING_METHODS.map(m => (
            <option key={m.value} value={m.value}>{m.label}</option>
          ))}
        </select>
      </div>
    </div>
  )
}
