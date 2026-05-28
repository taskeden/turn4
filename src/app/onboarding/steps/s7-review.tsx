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

export function S7Review({ state, onBack, onLaunch, launching, error, accentColor }: Props) {
  const { track, format, classes, account, firstEvent } = state

  const enabledSessions = [...format.raceFormat.sessions]
    .sort((a, b) => a.sort_order - b.sort_order)
    .filter(s => s.enabled)

  const firstEventDate = firstEvent.date
    ? new Date(firstEvent.date + 'T00:00:00').toLocaleDateString('en-US', {
        weekday: 'short', month: 'long', day: 'numeric', year: 'numeric',
      })
    : null

  return (
    <div className="flex items-start justify-center min-h-screen p-6 pt-16">
      <div className="w-full max-w-lg">
        <button onClick={onBack} className="text-zinc-500 hover:text-zinc-300 text-sm mb-6 flex items-center gap-1">
          ← Back
        </button>

        <h2 className="text-2xl font-black text-white mb-1">Review &amp; launch</h2>
        <p className="text-zinc-500 text-sm mb-8">Everything look right? Let&apos;s go.</p>

        <div className="space-y-3">
          {/* Track */}
          <div className="bg-zinc-900 border border-white/[0.06] rounded-xl p-4">
            <p className="text-xs font-bold text-zinc-500 uppercase tracking-wide mb-3">Track</p>
            <div className="space-y-1">
              <p className="text-sm text-white font-semibold">{track.name || '—'}</p>
              {track.nickname && <p className="text-xs text-zinc-500">{track.nickname}</p>}
              {(track.city || track.state) && (
                <p className="text-xs text-zinc-500">{[track.city, track.state].filter(Boolean).join(', ')}</p>
              )}
              <div className="flex items-center gap-3 mt-2 flex-wrap">
                <span className="text-xs text-zinc-500 capitalize">{track.surface}</span>
                {track.length && (
                  <>
                    <span className="text-zinc-700">·</span>
                    <span className="text-xs text-zinc-500">{track.length}</span>
                  </>
                )}
                <span className="text-zinc-700">·</span>
                <div className="flex items-center gap-1">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: track.primaryColor }} />
                  <span className="text-xs text-zinc-500 font-mono">{track.primaryColor}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Format */}
          <div className="bg-zinc-900 border border-white/[0.06] rounded-xl p-4">
            <p className="text-xs font-bold text-zinc-500 uppercase tracking-wide mb-3">Race Format</p>
            <div className="flex flex-wrap gap-2">
              {enabledSessions.map(s => (
                <span
                  key={s.id}
                  className="text-xs px-2.5 py-1 rounded-full bg-zinc-800 text-zinc-300 flex items-center gap-1.5"
                >
                  <span className="font-semibold">{s.name}</span>
                  <span className="text-zinc-600">
                    {s.duration}{s.duration_type === 'laps' ? 'L' : 'm'}
                  </span>
                </span>
              ))}
            </div>
            <div className="flex gap-4 mt-3">
              <span className="text-xs text-zinc-500">Points: {format.hasPointsSeason ? 'Yes' : 'No'}</span>
              <span className="text-xs text-zinc-500">Max transfer: {format.raceFormat.max_transfer_to_feature}</span>
            </div>
          </div>

          {/* Classes */}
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

          {/* First Event */}
          <div className="bg-zinc-900 border border-white/[0.06] rounded-xl p-4">
            <p className="text-xs font-bold text-zinc-500 uppercase tracking-wide mb-3">First Event</p>
            {firstEvent.skip ? (
              <p className="text-sm text-zinc-500">Skipped — set up from the dashboard</p>
            ) : (
              <div className="space-y-1">
                <p className="text-sm text-white font-semibold">{firstEvent.name || '—'}</p>
                {firstEventDate && <p className="text-xs text-zinc-500">{firstEventDate}</p>}
                {firstEvent.entryFee && <p className="text-xs text-zinc-500">${firstEvent.entryFee} entry fee</p>}
              </div>
            )}
          </div>

          {/* Account */}
          <div className="bg-zinc-900 border border-white/[0.06] rounded-xl p-4">
            <p className="text-xs font-bold text-zinc-500 uppercase tracking-wide mb-3">Account</p>
            <div className="space-y-1">
              <p className="text-sm text-white">{account.email || '—'}</p>
              <p className="text-xs text-zinc-500 capitalize">{account.role?.replace('_', ' ')}</p>
            </div>
          </div>
        </div>

        {error === 'EMAIL_EXISTS' ? (
          <div className="mt-4 text-sm text-red-400 bg-red-900/20 border border-red-900/40 rounded-lg px-4 py-3">
            An account with this email already exists.{' '}
            <a href="/login" className="underline hover:text-red-300 font-semibold">Sign in instead →</a>
          </div>
        ) : error ? (
          <p className="mt-4 text-sm text-red-400 bg-red-900/20 border border-red-900/40 rounded-lg px-4 py-3">{error}</p>
        ) : null}

        <button
          onClick={onLaunch}
          disabled={launching}
          style={{ backgroundColor: accentColor }}
          className="mt-6 w-full py-4 text-white font-black text-lg rounded-xl disabled:opacity-50 transition-opacity"
        >
          {launching ? 'Creating your account…' : 'Launch My Track 🏁'}
        </button>

        <p className="text-xs text-zinc-600 text-center mt-3">
          This creates your account, track, classes, and everything else in one step.
        </p>
      </div>
    </div>
  )
}
