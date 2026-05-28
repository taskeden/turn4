'use client'

import { useState, useTransition } from 'react'
import { updateFavoriteTrack } from '@/app/actions/driver-profile'

export interface TrackOption {
  id: string
  name: string
  city: string | null
  state: string | null
  primary_color: string | null
  slug: string
}

export function FavoriteTrackPicker({
  driverId,
  initialTrackId,
  tracks,
}: {
  driverId: string
  initialTrackId: string | null
  tracks: TrackOption[]
}) {
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(initialTrackId)
  const [open, setOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const [copied, setCopied] = useState(false)

  const selectedTrack = tracks.find(t => t.id === selectedId) ?? null

  const filtered = search.trim().length > 0
    ? tracks.filter(t =>
        t.name.toLowerCase().includes(search.toLowerCase()) ||
        (t.city && t.city.toLowerCase().includes(search.toLowerCase())) ||
        (t.state && t.state.toLowerCase().includes(search.toLowerCase()))
      )
    : tracks

  function select(track: TrackOption | null) {
    const newId = track?.id ?? null
    setSelectedId(newId)
    setOpen(false)
    setSearch('')
    startTransition(async () => {
      const res = await updateFavoriteTrack(driverId, newId)
      const msg = res.error
        ? res.error
        : track
          ? `Home track set to ${track.name}!`
          : 'Home track cleared'
      setToast(msg)
      setTimeout(() => setToast(null), 3000)
    })
  }

  function copyLink() {
    navigator.clipboard.writeText('turn4.live/onboarding')
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="relative">
      {selectedTrack ? (
        <div className="flex items-center justify-between bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-3 h-3 rounded-full flex-shrink-0"
              style={{ backgroundColor: selectedTrack.primary_color ?? '#E8651A' }}
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{selectedTrack.name}</p>
              {(selectedTrack.city || selectedTrack.state) && (
                <p className="text-xs text-zinc-500">{[selectedTrack.city, selectedTrack.state].filter(Boolean).join(', ')}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0 ml-3">
            <button
              onClick={() => { setOpen(true) }}
              className="text-xs text-[#E8651A] hover:text-white transition-colors font-semibold"
            >
              Change
            </button>
            <button
              onClick={() => select(null)}
              className="text-xs text-zinc-600 hover:text-red-400 transition-colors"
            >
              Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="w-full text-left bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-2.5 text-zinc-500 text-sm hover:border-zinc-500 transition-colors"
        >
          Search for your track...
        </button>
      )}

      {open && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => { setOpen(false); setSearch('') }}
          />
          <div className="absolute top-full mt-1 left-0 right-0 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl z-20 overflow-hidden">
            <div className="p-3 border-b border-zinc-800">
              <input
                autoFocus
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search tracks..."
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm placeholder-zinc-600 focus:outline-none focus:border-[#E8651A] transition-colors"
              />
            </div>
            <div className="max-h-56 overflow-y-auto">
              {filtered.length === 0 ? (
                <p className="text-zinc-600 text-sm text-center py-6">No tracks found</p>
              ) : (
                filtered.map(track => (
                  <button
                    key={track.id}
                    onClick={() => select(track)}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-zinc-800 transition-colors text-left"
                  >
                    <div
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: track.primary_color ?? '#E8651A' }}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">{track.name}</p>
                      {(track.city || track.state) && (
                        <p className="text-xs text-zinc-500">{[track.city, track.state].filter(Boolean).join(', ')}</p>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
            <div className="p-3 border-t border-zinc-800">
              <button
                onClick={() => { setOpen(false); setSearch('') }}
                className="text-xs text-zinc-600 hover:text-zinc-400 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </>
      )}

      <p className="text-xs text-zinc-600 mt-2">
        Don&apos;t see your track?{' '}
        <button onClick={copyLink} className="text-[#E8651A] hover:text-white transition-colors font-semibold">
          {copied ? 'Copied!' : 'Copy turn4.live/onboarding'}
        </button>
        {' '}and share with your track promoter — once they join, you can add them here.
      </p>

      {isPending && (
        <div className="absolute top-2 right-2">
          <div className="w-4 h-4 border-2 border-[#E8651A] border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl font-semibold text-sm shadow-2xl bg-[#E8651A] text-black">
          {toast}
        </div>
      )}
    </div>
  )
}
