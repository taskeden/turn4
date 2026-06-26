'use client'

import { useTransition, useState, useRef, useEffect } from 'react'
import { setActiveTenant } from '@/app/actions/tenant'

const TRACK_TYPE_LABELS: Record<string, string> = {
  kart_track: 'Kart Track',
  go_kart: 'Kart Track',
  dirt_oval: 'Dirt Oval',
  asphalt_oval: 'Asphalt Oval',
  drag_strip: 'Drag Strip',
  road_course: 'Road Course',
}

export interface TrackOption {
  id: string
  name: string
  track_type: string
  primary_color: string
}

export default function TrackSelector({
  tracks,
  activeTenantId,
}: {
  tracks: TrackOption[]
  activeTenantId: string | null
}) {
  const [isPending, startTransition] = useTransition()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const active = tracks.find(t => t.id === activeTenantId) ?? tracks[0] ?? null

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  if (tracks.length === 0) {
    return (
      <div className="flex items-center gap-2 bg-zinc-900 border border-white/[0.07] rounded-lg px-3 py-2">
        <span className="text-sm text-zinc-500">No tracks found</span>
        <a href="/settings" className="text-xs text-[#ff5a1f] hover:underline ml-2">
          Set up a track →
        </a>
      </div>
    )
  }

  const trackLabel = active ? (TRACK_TYPE_LABELS[active.track_type] ?? active.track_type) : null

  // Single track — static pill, no dropdown
  if (tracks.length === 1) {
    return (
      <div className="flex items-center gap-2 bg-zinc-900 border border-white/[0.07] rounded-lg px-3 py-2">
        <div
          className="w-1.5 h-1.5 rounded-full flex-shrink-0"
          style={{ background: active?.primary_color ?? '#ff5a1f' }}
        />
        <span className="text-sm font-semibold text-white">{active?.name}</span>
        {trackLabel && (
          <span className="text-xs text-zinc-600 border-l border-zinc-800 pl-2 ml-1">
            {trackLabel}
          </span>
        )}
      </div>
    )
  }

  // Multiple tracks — dropdown
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        disabled={isPending}
        className="flex items-center gap-2 bg-zinc-900 border border-white/[0.07] rounded-lg px-3 py-2 hover:bg-zinc-800 transition-colors disabled:opacity-60"
      >
        <div
          className="w-1.5 h-1.5 rounded-full flex-shrink-0"
          style={{ background: active?.primary_color ?? '#ff5a1f' }}
        />
        <span className="text-sm font-semibold text-white">{active?.name ?? 'Select Track'}</span>
        {trackLabel && (
          <span className="text-xs text-zinc-600 border-l border-zinc-800 pl-2 ml-1">
            {trackLabel}
          </span>
        )}
        <svg
          className={`w-3 h-3 text-zinc-500 ml-1 transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
        </svg>
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-1 w-56 bg-zinc-900 border border-white/[0.07] rounded-xl shadow-xl z-50 py-1 overflow-hidden">
          {tracks.map(track => (
            <button
              key={track.id}
              onClick={() => {
                setOpen(false)
                startTransition(() => setActiveTenant(track.id))
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-zinc-800 transition-colors"
            >
              <div
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ background: track.primary_color }}
              />
              <div className="min-w-0">
                <div className={`text-sm font-semibold truncate ${track.id === active?.id ? 'text-white' : 'text-zinc-300'}`}>
                  {track.name}
                </div>
                <div className="text-[11px] text-zinc-600">
                  {TRACK_TYPE_LABELS[track.track_type] ?? track.track_type}
                </div>
              </div>
              {track.id === active?.id && (
                <svg className="w-3.5 h-3.5 text-[#ff5a1f] ml-auto flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
