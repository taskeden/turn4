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
      } else {
        startTransition(async () => { await setStage(event.id, stage) })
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
            <div className="w-7 h-7 rounded flex items-center justify-center flex-shrink-0" style={{ background: '#ff5a1f' }}>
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
                disabled={locked || pending}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded text-left transition-all text-xs font-semibold ${
                  locked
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
                      ? { background: '#ff5a1f', color: 'white' }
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

        {/* Broadcast — open the audience-facing TV / projector screen */}
        <div className="px-3 pt-2">
          <a
            href={`/broadcast/${event.id}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 w-full rounded px-3 py-2.5 text-xs font-black text-white transition-all hover:brightness-110"
            style={{ background: 'linear-gradient(135deg, #ff5a1f 0%, #b82d24 100%)' }}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 17.25v1.007a3 3 0 01-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0115 18.257V17.25m6-12V15a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 15V5.25m18 0A2.25 2.25 0 0018.75 3H5.25A2.25 2.25 0 003 5.25m18 0V12a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 12V5.25" />
            </svg>
            Broadcast
          </a>
        </div>

        {/* Live indicator */}
        <div className="px-4 py-3 border-t border-white/[0.06]">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full animate-race-pulse" style={{ background: '#ff5a1f' }} />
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
