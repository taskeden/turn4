'use client'

import type { FirstEventData, ClassRow } from '../wizard'

interface Props {
  data: FirstEventData
  classes: ClassRow[]
  featureLaps: string
  onChange: (data: FirstEventData) => void
  onNext: () => void
  onBack: () => void
  accentColor: string
}

const inputCls = "w-full bg-zinc-900/80 border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/20"
const labelCls = "block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wide"

export function S6Event({ data, classes, featureLaps, onChange, onNext, onBack, accentColor }: Props) {
  function toggleClass(localId: string) {
    const selected = data.selectedLocalIds.includes(localId)
      ? data.selectedLocalIds.filter(id => id !== localId)
      : [...data.selectedLocalIds, localId]
    onChange({ ...data, selectedLocalIds: selected })
  }

  return (
    <div className="flex items-start justify-center min-h-screen p-6 pt-16">
      <div className="w-full max-w-lg">
        <button onClick={onBack} className="text-zinc-500 hover:text-zinc-300 text-sm mb-6 flex items-center gap-1">
          ← Back
        </button>

        <h2 className="text-2xl font-black text-white mb-1">First event</h2>
        <p className="text-zinc-500 text-sm mb-6">Get your first race night on the calendar.</p>

        <div className="flex gap-3 mb-6">
          <button
            onClick={() => onChange({ ...data, skip: false })}
            style={!data.skip ? { backgroundColor: accentColor } : {}}
            className={`flex-1 py-2.5 rounded-xl border text-sm font-bold transition-all ${
              !data.skip
                ? 'text-white border-transparent'
                : 'border-white/[0.08] text-zinc-400 hover:border-white/20'
            }`}
          >
            Set up first event
          </button>
          <button
            onClick={() => onChange({ ...data, skip: true })}
            style={data.skip ? { backgroundColor: accentColor } : {}}
            className={`flex-1 py-2.5 rounded-xl border text-sm font-bold transition-all ${
              data.skip
                ? 'text-white border-transparent'
                : 'border-white/[0.08] text-zinc-400 hover:border-white/20'
            }`}
          >
            Skip for now
          </button>
        </div>

        {data.skip ? (
          <div className="p-6 bg-zinc-900 border border-white/[0.06] rounded-xl text-center mb-6">
            <p className="text-zinc-400 text-sm">You can always create your first event from the dashboard.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className={labelCls}>Event Name</label>
              <input
                type="text"
                value={data.name}
                onChange={e => onChange({ ...data, name: e.target.value })}
                placeholder="Round 1"
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Date</label>
              <input
                type="date"
                value={data.date}
                onChange={e => onChange({ ...data, date: e.target.value })}
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Entry Fee / Kart</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 text-sm">$</span>
                  <input
                    type="number"
                    min="0"
                    value={data.entryFee}
                    onChange={e => onChange({ ...data, entryFee: e.target.value })}
                    className={inputCls + ' pl-8'}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Feature Laps</label>
                <input
                  type="number"
                  min="1"
                  value={data.featureLaps || featureLaps}
                  onChange={e => onChange({ ...data, featureLaps: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            {classes.length > 0 && (
              <div>
                <label className={labelCls}>Classes Racing</label>
                <div className="space-y-2">
                  {classes.map(cls => {
                    const selected = data.selectedLocalIds.includes(cls.localId)
                    return (
                      <button
                        key={cls.localId}
                        onClick={() => toggleClass(cls.localId)}
                        className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all ${
                          selected
                            ? 'border-white/20 bg-zinc-800'
                            : 'border-white/[0.06] bg-zinc-900 text-zinc-500'
                        }`}
                      >
                        <div
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: cls.color }}
                        />
                        <span className="text-sm font-semibold flex-1 text-left text-white">{cls.name}</span>
                        <span className={`text-xs font-bold transition-colors ${selected ? 'text-zinc-300' : 'text-zinc-600'}`}>
                          {selected ? '✓' : '+'}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}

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
