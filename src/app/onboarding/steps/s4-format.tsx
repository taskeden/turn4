'use client'

import type { FormatData } from '../wizard'

interface Props {
  data: FormatData
  onChange: (data: FormatData) => void
  onNext: () => void
  onBack: () => void
  accentColor: string
}

const labelCls = "block text-xs font-semibold text-zinc-400 mb-3 uppercase tracking-wide"

const FORMAT_OPTIONS = [
  { value: 'pill_heat_bmain_feature', label: 'Pill Draw → Heats → B-Main → Feature', badge: 'Most Common' },
  { value: 'pill_heat_feature', label: 'Pill Draw → Heats → Feature', badge: null },
  { value: 'feature_only', label: 'Feature Only', badge: null },
]

const HEAT_LAPS = ['8', '10', '12']
const FEATURE_LAPS = ['15', '20', '25', '30']

export function S4Format({ data, onChange, onNext, onBack, accentColor }: Props) {
  return (
    <div className="flex items-start justify-center min-h-screen p-6 pt-16">
      <div className="w-full max-w-lg">
        <button onClick={onBack} className="text-zinc-500 hover:text-zinc-300 text-sm mb-6 flex items-center gap-1">
          ← Back
        </button>

        <h2 className="text-2xl font-black text-white mb-1">Race format</h2>
        <p className="text-zinc-500 text-sm mb-8">How do you typically structure your race nights?</p>

        <div className="space-y-6">
          <div>
            <label className={labelCls}>Race Format</label>
            <div className="space-y-2">
              {FORMAT_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => onChange({ ...data, raceFormat: opt.value })}
                  className={`w-full flex items-center justify-between p-4 rounded-xl border text-left transition-all ${
                    data.raceFormat === opt.value
                      ? 'border-current text-white'
                      : 'border-white/[0.08] text-zinc-400 hover:border-white/20'
                  }`}
                  style={data.raceFormat === opt.value ? { borderColor: accentColor, color: 'white' } : {}}
                >
                  <span className="text-sm font-semibold">{opt.label}</span>
                  {opt.badge && (
                    <span
                      className="text-xs font-bold px-2 py-0.5 rounded ml-3 shrink-0"
                      style={{ backgroundColor: accentColor + '33', color: accentColor }}
                    >
                      {opt.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {data.raceFormat !== 'feature_only' && (
            <div>
              <label className={labelCls}>Heat Laps</label>
              <div className="flex gap-2">
                {HEAT_LAPS.map(l => (
                  <button
                    key={l}
                    onClick={() => onChange({ ...data, heatLaps: l })}
                    style={data.heatLaps === l ? { backgroundColor: accentColor } : {}}
                    className={`flex-1 py-3 rounded-xl border text-sm font-bold transition-all ${
                      data.heatLaps === l
                        ? 'text-white border-transparent'
                        : 'border-white/[0.08] text-zinc-400 hover:border-white/20'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className={labelCls}>Feature Laps</label>
            <div className="flex gap-2">
              {FEATURE_LAPS.map(l => (
                <button
                  key={l}
                  onClick={() => onChange({ ...data, featureLaps: l })}
                  style={data.featureLaps === l ? { backgroundColor: accentColor } : {}}
                  className={`flex-1 py-3 rounded-xl border text-sm font-bold transition-all ${
                    data.featureLaps === l
                      ? 'text-white border-transparent'
                      : 'border-white/[0.08] text-zinc-400 hover:border-white/20'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={labelCls}>Points Season</label>
            <div className="flex gap-3">
              {[{ val: true, label: 'Yes' }, { val: false, label: 'No' }].map(opt => (
                <button
                  key={String(opt.val)}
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

          <div>
            <label className={labelCls}>Financial Tracking</label>
            <div className="flex gap-3">
              {[{ val: true, label: 'Yes' }, { val: false, label: 'No' }].map(opt => (
                <button
                  key={String(opt.val)}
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
        </div>

        <button
          onClick={onNext}
          style={{ backgroundColor: accentColor }}
          className="mt-8 w-full py-4 text-white font-black text-base rounded-xl"
        >
          Continue →
        </button>
      </div>
    </div>
  )
}
