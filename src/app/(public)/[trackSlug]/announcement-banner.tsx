'use client'

import { useState } from 'react'

export function AnnouncementBanner({ text, color }: { text: string; color: string }) {
  const [dismissed, setDismissed] = useState(false)
  if (dismissed) return null
  return (
    <div
      className="relative rounded-xl border px-4 py-3 text-sm"
      style={{ background: `${color}12`, borderColor: `${color}35` }}
    >
      <div className="flex items-start gap-3 pr-6">
        <span className="text-base flex-shrink-0" style={{ color }}>📢</span>
        <p className="text-zinc-200 leading-relaxed">{text}</p>
      </div>
      <button
        onClick={() => setDismissed(true)}
        className="absolute right-3 top-3 w-5 h-5 flex items-center justify-center text-zinc-500 hover:text-white transition-colors rounded"
        aria-label="Dismiss announcement"
      >
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  )
}
