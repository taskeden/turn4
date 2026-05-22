'use client'

import { STAGE_ORDER, STAGE_LABELS, type RaceNightStage } from './types'
import type { Event } from '@/types/database'
import { formatDateShort } from '@/lib/utils'
import { setStage, advanceToHotLaps } from '@/app/actions/race-night'
import { useTransition, useState } from 'react'

interface ShellProps {
  event: Event
  currentStage: RaceNightStage
  checkedInCount?: number
  children: React.ReactNode
}

export function RaceNightShell({ event, currentStage, checkedInCount = 0, children }: ShellProps) {
  const [pending, startTransition] = useTransition()
  const [sidebarError, setSidebarError] = useState<string | null>(null)
  const currentIdx = STAGE_ORDER.indexOf(currentStage)

  function handleStageClick(stage: RaceNightStage) {
    const idx = STAGE_ORDER.indexOf(stage)
    if (idx > currentIdx + 1) return // can't skip ahead
    if (idx === currentIdx) return // already here

    setSidebarError(null)

    if (idx > currentIdx) {
      // Forward progression — call specific advance actions with validation
      if (stage === 'hotlaps') {
        startTransition(async () => {
          const result = await advanceToHotLaps(event.id)
          if (result?.error) setSidebarError(result.error)
        })
        return
      }
      // Other forward transitions require content-area buttons
      return
    }

    // Backward navigation — always allowed
    startTransition(async () => { await setStage(event.id, stage) })
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="w-52 flex-shrink-0 flex flex-col bg-zinc-950 border-r border-white/[0.05]">
        {/* Header */}
        <div className="px-4 py-4 border-b border-white/[0.05]">
          <a href="/race-night" className="text-zinc-600 text-xs hover:text-zinc-400 mb-2 inline-block">
            ← Back
          </a>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-6 h-6 rounded bg-[#22C55E] flex items-center justify-center flex-shrink-0">
              <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </div>
            <span className="text-xs font-black tracking-[0.12em] text-white">RACE NIGHT</span>
          </div>
          <p className="text-xs text-zinc-500 font-semibold truncate">{event.name}</p>
          <p className="text-[10px] text-zinc-700">{formatDateShort(event.event_date)}</p>
        </div>

        {/* Stage list */}
        <nav className="flex-1 px-2 py-3 space-y-0.5">
          {STAGE_ORDER.map((stage, idx) => {
            const done = idx < currentIdx
            const active = stage === currentStage
            const isNextStep = idx === currentIdx + 1
            const locked = idx > currentIdx + 1

            return (
              <button
                key={stage}
                onClick={() => handleStageClick(stage)}
                disabled={locked || pending || (isNextStep && stage !== 'hotlaps')}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-left transition-all text-xs font-semibold ${
                  active
                    ? 'bg-[#22C55E]/15 text-white'
                    : done
                    ? 'text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.03]'
                    : locked
                    ? 'text-zinc-700 cursor-not-allowed'
                    : isNextStep && stage !== 'hotlaps'
                    ? 'text-zinc-700 cursor-not-allowed'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.03]'
                }`}
              >
                <span className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 text-[10px] font-black ${
                  active ? 'bg-[#22C55E] text-white' : done ? 'bg-green-900/60 text-green-400' : 'bg-zinc-800 text-zinc-600'
                }`}>
                  {done ? '✓' : idx + 1}
                </span>
                {STAGE_LABELS[stage]}
              </button>
            )
          })}
        </nav>

        {/* Error display */}
        {sidebarError && (
          <div className="mx-3 mb-2 px-3 py-2 bg-red-950/60 border border-red-800/40 rounded-lg text-[10px] text-red-400 leading-tight">
            {sidebarError}
            <button onClick={() => setSidebarError(null)} className="ml-1 text-red-600 hover:text-red-400">✕</button>
          </div>
        )}

        {/* Live indicator */}
        <div className="px-4 py-3 border-t border-white/[0.05]">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            <span className="text-[10px] text-zinc-600 font-semibold uppercase tracking-widest">Live</span>
          </div>
          {checkedInCount > 0 && (
            <p className="text-[10px] text-zinc-700 mt-0.5">{checkedInCount} checked in</p>
          )}
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto bg-[#080808]">
        {children}
      </main>
    </div>
  )
}
