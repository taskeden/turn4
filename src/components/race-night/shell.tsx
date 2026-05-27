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
    if (idx > currentIdx + 1) return
    if (idx === currentIdx) return

    setSidebarError(null)

    if (idx > currentIdx) {
      if (stage === 'hotlaps') {
        startTransition(async () => {
          const result = await advanceToHotLaps(event.id)
          if (result?.error) setSidebarError(result.error)
        })
        return
      }
      return
    }

    startTransition(async () => { await setStage(event.id, stage) })
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="w-56 flex-shrink-0 flex flex-col border-r border-white/[0.06]" style={{ background: '#111111' }}>
        {/* Header */}
        <div className="px-4 py-4 border-b border-white/[0.06]">
          <a href="/race-night" className="text-xs hover:opacity-70 mb-3 inline-block transition-opacity" style={{ color: '#E8E0D0', opacity: 0.4 }}>
            ← Back
          </a>
          <div className="flex items-center gap-2 mb-1.5">
            <div className="w-7 h-7 rounded flex items-center justify-center flex-shrink-0" style={{ background: '#E8651A' }}>
              <span className="font-display text-white text-sm leading-none">T4</span>
            </div>
            <span className="font-display text-chalk text-lg tracking-wide leading-none">RACE NIGHT</span>
          </div>
          <p className="text-xs font-semibold truncate" style={{ color: '#F5F0E8', opacity: 0.7 }}>{event.name}</p>
          <p className="text-[10px] mt-0.5" style={{ color: '#E8E0D0', opacity: 0.35 }}>{formatDateShort(event.event_date)}</p>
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
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded text-left transition-all text-xs font-semibold ${
                  locked || (isNextStep && stage !== 'hotlaps')
                    ? 'cursor-not-allowed opacity-30'
                    : 'cursor-pointer'
                }`}
                style={
                  active
                    ? { background: 'rgba(232,101,26,0.15)', color: '#F5F0E8' }
                    : done
                    ? { color: 'rgba(232,224,208,0.45)' }
                    : { color: 'rgba(232,224,208,0.25)' }
                }
              >
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 text-[10px] font-black"
                  style={
                    active
                      ? { background: '#E8651A', color: 'white' }
                      : done
                      ? { background: 'rgba(45,90,27,0.6)', color: '#2D5A1B' }
                      : { background: '#2D2D2D', color: 'rgba(232,224,208,0.3)' }
                  }
                >
                  {done ? '✓' : idx + 1}
                </span>
                {STAGE_LABELS[stage]}
              </button>
            )
          })}
        </nav>

        {/* Error display */}
        {sidebarError && (
          <div className="mx-3 mb-2 px-3 py-2 rounded text-[10px] leading-tight" style={{ background: 'rgba(204,34,34,0.15)', border: '1px solid rgba(204,34,34,0.3)', color: '#CC2222' }}>
            {sidebarError}
            <button onClick={() => setSidebarError(null)} className="ml-1 opacity-60 hover:opacity-100">✕</button>
          </div>
        )}

        {/* Live indicator */}
        <div className="px-4 py-3 border-t border-white/[0.06]">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full animate-race-pulse" style={{ background: '#E8651A' }} />
            <span className="font-display text-chalk text-sm tracking-wider">LIVE</span>
          </div>
          {checkedInCount > 0 && (
            <p className="text-[10px] mt-0.5" style={{ color: '#E8E0D0', opacity: 0.35 }}>{checkedInCount} checked in</p>
          )}
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto" style={{ background: '#1A1A1A' }}>
        {children}
      </main>
    </div>
  )
}
