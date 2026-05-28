'use client'

import { useState, useTransition } from 'react'
import { RaceFormatBuilder } from '@/components/race-format-builder'
import { saveRaceFormat } from '@/app/actions/settings'
import type { RaceFormat } from '@/lib/race-format'
import { DEFAULT_RACE_FORMAT } from '@/lib/race-format'

interface Props {
  initialFormat: RaceFormat | null
  accentColor?: string
}

export function RaceFormatSection({ initialFormat, accentColor = '#E8651A' }: Props) {
  const [format, setFormat] = useState<RaceFormat>(initialFormat ?? DEFAULT_RACE_FORMAT)
  const [pending, start] = useTransition()
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function handleSave() {
    setSaved(false)
    setError(null)
    start(async () => {
      const result = await saveRaceFormat(format)
      if (result.error) {
        setError(result.error)
      } else {
        setSaved(true)
        setTimeout(() => setSaved(false), 3000)
      }
    })
  }

  return (
    <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-6 space-y-5">
      <div>
        <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Race Format</h2>
        <p className="text-xs text-zinc-600 mt-1">
          Your default race night format — sessions, order, and duration. Override per-event any time.
        </p>
      </div>

      <RaceFormatBuilder value={format} onChange={setFormat} accentColor={accentColor} />

      <div className="flex items-center justify-between pt-2 border-t border-white/[0.04]">
        <div>
          {error && <p className="text-sm text-red-400">{error}</p>}
          {saved && !error && (
            <p className="text-sm text-green-400 flex items-center gap-1.5">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
              </svg>
              Format saved!
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={pending}
          className="rounded-xl text-white font-bold px-6 py-3 text-sm disabled:opacity-50 flex items-center gap-2 hover:brightness-110 transition-all"
          style={{ background: accentColor }}
        >
          {pending ? (
            <>
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Saving…
            </>
          ) : 'Save Format'}
        </button>
      </div>
    </div>
  )
}
