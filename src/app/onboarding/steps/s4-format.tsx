'use client'

import type { FormatData, FormatSessions } from '../wizard'

interface Props {
  data: FormatData
  onChange: (data: FormatData) => void
  onNext: () => void
  onBack: () => void
  accentColor: string
}

const labelCls = "block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wide"
const selectCls = "w-full bg-zinc-900/80 border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-white/20"
const numInputCls = "w-20 bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-1.5 text-sm text-white text-center font-bold focus:outline-none focus:border-white/20 tabular-nums"

type SessionKey = keyof FormatSessions

interface SessionDef {
  key: SessionKey
  label: string
  locked?: boolean
  defaultLaps: number
  min: number
  max: number
}

const SESSIONS: SessionDef[] = [
  { key: 'hot_laps',    label: 'Hot Laps',             locked: true,  defaultLaps: 3,  min: 1, max: 20 },
  { key: 'qualifying',  label: 'Qualifying / Time Trials',             defaultLaps: 2,  min: 1, max: 20 },
  { key: 'heat_races',  label: 'Heat Races',                           defaultLaps: 10, min: 1, max: 50 },
  { key: 'dash',        label: 'Dash',                                 defaultLaps: 5,  min: 1, max: 50 },
  { key: 'semi',        label: 'Semi Feature',                         defaultLaps: 12, min: 1, max: 50 },
  { key: 'b_main',      label: 'B-Main',                              defaultLaps: 12, min: 1, max: 50 },
  { key: 'c_main',      label: 'C-Main',                              defaultLaps: 10, min: 1, max: 50 },
  { key: 'lcq',         label: 'Last Chance Qualifier (LCQ)',          defaultLaps: 8,  min: 1, max: 50 },
  { key: 'consolation', label: 'Consolation Race',                     defaultLaps: 8,  min: 1, max: 50 },
  { key: 'feature',     label: 'Feature / A-Main',     locked: true,  defaultLaps: 20, min: 1, max: 100 },
]

const QUALIFYING_METHODS = [
  { value: 'pill_draw',      label: 'Pill Draw (most common)' },
  { value: 'time_trials',    label: 'Time Trials / Hot Laps Timed' },
  { value: 'points_order',   label: 'Points Order' },
  { value: 'random_draw',    label: 'Random Draw' },
  { value: 'owner_points',   label: 'Owner Points' },
  { value: 'prev_results',   label: 'Previous Race Results' },
]

const INVERT_OPTIONS = [
  { value: 'none',     label: 'No invert (fastest to slowest)' },
  { value: 'top4',     label: 'Invert top 4' },
  { value: 'top6',     label: 'Invert top 6' },
  { value: 'top8',     label: 'Invert top 8' },
  { value: 'full',     label: 'Full invert' },
  { value: 'custom',   label: 'Custom' },
]

function setSession(data: FormatData, key: SessionKey, patch: Partial<{ enabled: boolean; laps: number }>): FormatData {
  return {
    ...data,
    sessions: {
      ...data.sessions,
      [key]: { ...data.sessions[key], ...patch },
    },
  }
}

export function S4Format({ data, onChange, onNext, onBack, accentColor }: Props) {
  const s = data.sessions

  function toggleSession(key: SessionKey) {
    const def = SESSIONS.find(d => d.key === key)!
    const current = s[key]
    const next = !current.enabled
    let updated = setSession(data, key, { enabled: next })
    if (next && current.laps === 0) {
      updated = setSession(updated, key, { laps: def.defaultLaps })
    }
    onChange(updated)
  }

  function setLaps(key: SessionKey, laps: number) {
    onChange(setSession(data, key, { laps }))
  }

  const showQualifying = s.qualifying.enabled
  const showBMain = s.b_main.enabled
  const showCMain = s.c_main.enabled
  const showLcq = s.lcq.enabled
  const showTransfers = s.heat_races.enabled || showBMain || showCMain || showLcq

  return (
    <div className="flex items-start justify-center min-h-screen p-6 pt-16 pb-24">
      <div className="w-full max-w-lg">
        <button type="button" onClick={onBack} className="text-zinc-500 hover:text-zinc-300 text-sm mb-6 flex items-center gap-1">
          ← Back
        </button>

        <h2 className="text-2xl font-black text-white mb-1">Race format</h2>
        <p className="text-zinc-500 text-sm mb-8">Build your race night, exactly how you run it.</p>

        {/* ── Format Builder ── */}
        <div className="mb-6">
          <label className={labelCls}>Build Your Race Night Format</label>
          <p className="text-xs text-zinc-600 mb-3">Check every session that runs at your track.</p>

          <div className="bg-zinc-900 border border-white/[0.08] rounded-2xl overflow-hidden divide-y divide-white/[0.05]">
            {SESSIONS.map((def) => {
              const session = s[def.key]
              const isEnabled = session.enabled
              const isLocked = def.locked

              return (
                <div key={def.key} className="overflow-hidden">
                  {/* Row header */}
                  <div className="flex items-center gap-3 px-4 py-3.5">
                    {/* Checkbox */}
                    <button
                      type="button"
                      disabled={isLocked}
                      onClick={() => !isLocked && toggleSession(def.key)}
                      className={`w-5 h-5 rounded flex items-center justify-center flex-shrink-0 border transition-all ${
                        isEnabled
                          ? 'border-transparent'
                          : 'border-white/[0.15] bg-transparent'
                      } ${isLocked ? 'cursor-default' : 'cursor-pointer'}`}
                      style={isEnabled ? { backgroundColor: accentColor } : {}}
                      aria-label={`Toggle ${def.label}`}
                    >
                      {isEnabled && (
                        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                        </svg>
                      )}
                    </button>

                    {/* Label */}
                    <span className={`text-sm font-semibold flex-1 ${isEnabled ? 'text-white' : 'text-zinc-500'}`}>
                      {def.label}
                    </span>

                    {/* Locked badge */}
                    {isLocked && (
                      <span className="text-[10px] text-zinc-600 font-bold uppercase tracking-wider">Required</span>
                    )}

                    {/* Laps display when disabled */}
                    {!isEnabled && !isLocked && (
                      <span className="text-xs text-zinc-700">{def.defaultLaps} laps</span>
                    )}
                  </div>

                  {/* Expanded laps input */}
                  <div
                    className="overflow-hidden transition-all duration-200"
                    style={{ maxHeight: isEnabled ? '80px' : 0 }}
                  >
                    <div className="flex items-center gap-3 px-4 pb-3.5 pl-12">
                      <span className="text-xs text-zinc-500">Laps:</span>
                      <input
                        type="number"
                        min={def.min}
                        max={def.max}
                        value={session.laps || def.defaultLaps}
                        onChange={e => {
                          const v = parseInt(e.target.value, 10)
                          if (!isNaN(v) && v >= def.min && v <= def.max) setLaps(def.key, v)
                        }}
                        className={numInputCls}
                      />
                      <span className="text-xs text-zinc-600">({def.min}–{def.max})</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* ── Transfer Spots ── */}
        {showTransfers && (
          <div className="mb-6">
            <label className={labelCls}>Transfer Spots</label>
            <div className="bg-zinc-900 border border-white/[0.08] rounded-2xl overflow-hidden divide-y divide-white/[0.05]">
              {s.heat_races.enabled && (
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-sm text-zinc-300">Heat → Feature transfers</span>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={data.heatTransfers}
                    onChange={e => {
                      const v = parseInt(e.target.value, 10)
                      if (!isNaN(v) && v >= 1) onChange({ ...data, heatTransfers: v })
                    }}
                    className={numInputCls}
                  />
                </div>
              )}
              {showBMain && (
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-sm text-zinc-300">B-Main → Feature transfers</span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={data.bMainTransfers}
                    onChange={e => {
                      const v = parseInt(e.target.value, 10)
                      if (!isNaN(v) && v >= 1) onChange({ ...data, bMainTransfers: v })
                    }}
                    className={numInputCls}
                  />
                </div>
              )}
              {showCMain && (
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-sm text-zinc-300">C-Main → B-Main transfers</span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={data.cMainTransfers}
                    onChange={e => {
                      const v = parseInt(e.target.value, 10)
                      if (!isNaN(v) && v >= 1) onChange({ ...data, cMainTransfers: v })
                    }}
                    className={numInputCls}
                  />
                </div>
              )}
              {showLcq && (
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-sm text-zinc-300">LCQ → Feature transfers</span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={data.lcqTransfers}
                    onChange={e => {
                      const v = parseInt(e.target.value, 10)
                      if (!isNaN(v) && v >= 1) onChange({ ...data, lcqTransfers: v })
                    }}
                    className={numInputCls}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Qualifying Method ── */}
        <div className="mb-6">
          <label className={labelCls}>Qualifying Method</label>
          <select
            value={data.qualifyingMethod}
            onChange={e => onChange({ ...data, qualifyingMethod: e.target.value })}
            className={selectCls}
          >
            {QUALIFYING_METHODS.map(m => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
        </div>

        {/* ── Grid Invert ── */}
        <div className="mb-6">
          <label className={labelCls}>Starting Grid Invert</label>
          <select
            value={data.invertOption}
            onChange={e => onChange({ ...data, invertOption: e.target.value })}
            className={selectCls}
          >
            {INVERT_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          {data.invertOption === 'custom' && (
            <div className="mt-3 flex items-center gap-3">
              <span className="text-sm text-zinc-400">Invert top</span>
              <input
                type="number"
                min={2}
                max={30}
                value={data.invertCustom || 6}
                onChange={e => {
                  const v = parseInt(e.target.value, 10)
                  if (!isNaN(v) && v >= 2) onChange({ ...data, invertCustom: v })
                }}
                className={numInputCls}
              />
              <span className="text-sm text-zinc-400">starters</span>
            </div>
          )}
        </div>

        {/* ── Points Season ── */}
        <div className="mb-5">
          <label className={labelCls}>Points Season</label>
          <div className="flex gap-2">
            {[{ val: true, label: 'Yes' }, { val: false, label: 'No' }].map(opt => (
              <button
                key={String(opt.val)}
                type="button"
                onClick={() => onChange({ ...data, hasPointsSeason: opt.val })}
                style={data.hasPointsSeason === opt.val ? { backgroundColor: accentColor } : {}}
                className={`flex-1 py-3 rounded-xl border text-sm font-bold transition-all ${
                  data.hasPointsSeason === opt.val
                    ? 'text-white border-transparent'
                    : 'border-white/[0.08] text-zinc-400 hover:border-white/20'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Financial Tracking ── */}
        <div className="mb-8">
          <label className={labelCls}>Financial Tracking</label>
          <div className="flex gap-2">
            {[{ val: true, label: 'Yes' }, { val: false, label: 'No' }].map(opt => (
              <button
                key={String(opt.val)}
                type="button"
                onClick={() => onChange({ ...data, hasFinancialTracking: opt.val })}
                style={data.hasFinancialTracking === opt.val ? { backgroundColor: accentColor } : {}}
                className={`flex-1 py-3 rounded-xl border text-sm font-bold transition-all ${
                  data.hasFinancialTracking === opt.val
                    ? 'text-white border-transparent'
                    : 'border-white/[0.08] text-zinc-400 hover:border-white/20'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onNext}
          style={{ backgroundColor: accentColor }}
          className="w-full py-4 text-white font-black text-base rounded-xl"
        >
          Continue →
        </button>
      </div>
    </div>
  )
}
