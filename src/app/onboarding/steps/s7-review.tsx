'use client'

import type { WizardState } from '../wizard'

interface Props {
  state: WizardState
  onBack: () => void
  onLaunch: () => Promise<void>
  launching: boolean
  error: string | null
  accentColor: string
}

const FORMAT_LABELS: Record<string, string> = {
  pill_heat_bmain_feature: 'Pill Draw → Heats → B-Main → Feature',
  pill_heat_feature: 'Pill Draw → Heats → Feature',
  feature_only: 'Feature Only',
}

export function S7Review({ state, onBack, onLaunch, launching, error, accentColor }: Props) {
  const { track, format, classes, firstEvent, account } = state

  return (
    <div className="flex items-start justify-center min-h-screen p-6 pt-16">
      <div className="w-full max-w-lg">
        <button onClick={onBack} className="text-zinc-500 hover:text-zinc-300 text-sm mb-6 flex items-center gap-1">
          ← Back
        </button>

        <h2 className="text-2xl font-black text-white mb-1">Review & launch</h2>
        <p className="text-zinc-500 text-sm mb-8">Everything look right? Let&apos;s go.</p>

        <div className="space-y-3">
          <div className="bg-zinc-900 border border-white/[0.06] rounded-xl p-4">
            <p className="text-xs font-bold text-zinc-500 uppercase tracking-wide mb-3">Track</p>
            <div className="space-y-1">
              <p className="text-sm text-white font-semibold">{track.name || '—'}</p>
              {track.nickname && <p className="text-xs text-zinc-500">{track.nickname}</p>}
              {(track.city || track.state) && (
                <p className="text-xs text-zinc-500">{[track.city, track.state].filter(Boolean).join(', ')}</p>
              )}
              <div className="flex items-center gap-3 mt-2">
                <span className="text-xs text-zinc-500 capitalize">{track.surface}</span>
                <span className="text-zinc-700">·</span>
                <span className="text-xs text-zinc-500">{track.length}</span>
                <span className="text-zinc-700">·</span>
                <div className="flex items-center gap-1">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: track.primaryColor }} />
                  <span className="text-xs text-zinc-500 font-mono">{track.primaryColor}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-zinc-900 border border-white/[0.06] rounded-xl p-4">
            <p className="text-xs font-bold text-zinc-500 uppercase tracking-wide mb-3">Format</p>
            <div className="space-y-1">
              <p className="text-sm text-white">{FORMAT_LABELS[format.raceFormat] ?? format.raceFormat}</p>
              <div className="flex gap-4 mt-1">
                {format.raceFormat !== 'feature_only' && (
                  <span className="text-xs text-zinc-500">Heats: {format.heatLaps} laps</span>
                )}
                <span className="text-xs text-zinc-500">Feature: {format.featureLaps} laps</span>
                <span className="text-xs text-zinc-500">Points: {format.hasPointsSeason ? 'Yes' : 'No'}</span>
              </div>
            </div>
          </div>

          <div className="bg-zinc-900 border border-white/[0.06] rounded-xl p-4">
            <p className="text-xs font-bold text-zinc-500 uppercase tracking-wide mb-3">Classes ({classes.length})</p>
            <div className="flex flex-wrap gap-2">
              {classes.map(cls => (
                <div key={cls.localId} className="flex items-center gap-1.5 text-xs text-zinc-300 bg-zinc-800 px-2.5 py-1 rounded-full">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: cls.color }} />
                  {cls.name}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-zinc-900 border border-white/[0.06] rounded-xl p-4">
            <p className="text-xs font-bold text-zinc-500 uppercase tracking-wide mb-3">First Event</p>
            {firstEvent.skip ? (
              <p className="text-sm text-zinc-500">No first event set up</p>
            ) : (
              <div className="space-y-1">
                <p className="text-sm text-white font-semibold">{firstEvent.name || '—'}</p>
                {firstEvent.date && (
                  <p className="text-xs text-zinc-500">{new Date(firstEvent.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                )}
                {firstEvent.entryFee && (
                  <p className="text-xs text-zinc-500">Entry fee: ${firstEvent.entryFee}</p>
                )}
              </div>
            )}
          </div>

          <div className="bg-zinc-900 border border-white/[0.06] rounded-xl p-4">
            <p className="text-xs font-bold text-zinc-500 uppercase tracking-wide mb-3">Account</p>
            <div className="space-y-1">
              <p className="text-sm text-white">{account.email || '—'}</p>
              <p className="text-xs text-zinc-500 capitalize">{account.role?.replace('_', ' ')}</p>
            </div>
          </div>
        </div>

        {error && (
          <p className="mt-4 text-sm text-red-400 bg-red-900/20 border border-red-900/40 rounded-lg px-4 py-3">{error}</p>
        )}

        <button
          onClick={onLaunch}
          disabled={launching}
          style={{ backgroundColor: accentColor }}
          className="mt-6 w-full py-4 text-white font-black text-lg rounded-xl disabled:opacity-50 transition-opacity"
        >
          {launching ? 'Launching…' : 'Launch My Track 🏁'}
        </button>

        <p className="text-xs text-zinc-600 text-center mt-3">
          This will create your track, classes, and account.
        </p>
      </div>
    </div>
  )
}
