'use client'

import Link from 'next/link'

export function StartRaceNightButton() {
  return (
    <Link
      href="/race-night"
      className="flex items-center justify-between w-full rounded-2xl px-8 py-7 transition-all hover:brightness-110 group"
      style={{
        background: 'linear-gradient(135deg, #ff5a1f 0%, #b82d24 100%)',
        boxShadow: '0 8px 32px rgba(224, 58, 47, 0.35)',
      }}
    >
      <div className="flex items-center gap-5">
        <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center flex-shrink-0">
          <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 010 1.972l-11.54 6.347a1.125 1.125 0 01-1.667-.986V5.653z" />
          </svg>
        </div>
        <div>
          <div className="text-white font-black text-xl tracking-tight">Start Race Night</div>
          <div className="text-red-200/70 text-sm mt-0.5">
            Hot laps · Heat races · B-main · Feature
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 text-white/70 group-hover:text-white group-hover:gap-3 transition-all">
        <span className="text-sm font-bold uppercase tracking-wide">Go Live</span>
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
        </svg>
      </div>
    </Link>
  )
}
