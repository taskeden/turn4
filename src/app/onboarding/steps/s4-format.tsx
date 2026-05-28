'use client'

import { RaceFormatBuilder } from '@/components/race-format-builder'
import type { FormatData } from '../wizard'

interface Props {
  data: FormatData
  onChange: (data: FormatData) => void
  onNext: () => void
  onBack: () => void
  accentColor: string
}

const selectCls = "w-full bg-zinc-900/80 border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-white/20"
const numInputCls = "w-20 bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-1.5 text-sm text-white text-center font-bold focus:outline-none focus:border-white/20 tabular-nums"
const labelCls = "block text-xs font-semibold text-zinc-400 mb-2 uppercase tracking-wide"

const INVERT_OPTIONS = [
  { value: 'none',   label: 'No invert (fastest to slowest)' },
  { value: 'top4',   label: 'Invert top 4' },
  { value: 'top6',   label: 'Invert top 6' },
  { value: 'top8',   label: 'Invert top 8' },
  { value: 'full',   label: 'Full invert' },
  { value: 'custom', label: 'Custom' },
]

export function S4Format({ data, onChange, onNext, onBack, accentColor }: Props) {
  return (
    <div className="flex items-start justify-center min-h-screen p-6 pt-16 pb-24">
      <div className="w-full max-w-lg">
        <button type="button" onClick={onBack} className="text-zinc-500 hover:text-zinc-300 text-sm mb-6 flex items-center gap-1">
          ← Back
        </button>

        <h2 className="text-2xl font-black text-white mb-1">Race format</h2>
        <p className="text-zinc-500 text-sm mb-8">Build your race night exactly how you run it.</p>

        {/* ── Format Builder ── */}
        <div className="mb-6">
          <RaceFormatBuilder
            value={data.raceFormat}
            onChange={rf => onChange({ ...data, raceFormat: rf })}
            accentColor={accentColor}
          />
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
