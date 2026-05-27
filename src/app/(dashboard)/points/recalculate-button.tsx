'use client'

import { useState, useTransition } from 'react'
import { recalculateStandings } from '@/app/actions/points'

export function RecalculateButton() {
  const [isPending, startTransition] = useTransition()
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null)

  function handleClick() {
    setMessage(null)
    startTransition(async () => {
      const result = await recalculateStandings()
      if (result.error) {
        setMessage({ text: result.error, ok: false })
      } else {
        setMessage({ text: 'Standings updated', ok: true })
        setTimeout(() => setMessage(null), 3000)
      }
    })
  }

  return (
    <div className="flex items-center gap-3">
      {message && (
        <span className={`text-xs font-semibold ${message.ok ? 'text-green-400' : 'text-red-400'}`}>
          {message.text}
        </span>
      )}
      <button
        onClick={handleClick}
        disabled={isPending}
        title="Recalculate standings from official results"
        className="text-xs font-bold uppercase tracking-widest px-3 py-2 rounded-lg border border-zinc-800 text-zinc-600 hover:border-zinc-600 hover:text-zinc-400 disabled:opacity-40 transition-colors flex items-center gap-1.5"
      >
        {isPending ? (
          <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        ) : (
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
          </svg>
        )}
        Recalculate
      </button>
    </div>
  )
}
