'use client'

import { useState } from 'react'

interface TrackRow {
  id: string
  name: string
  slug: string
  city: string | null
  state: string | null
  color: string
  surface: string | null
  shape: string | null
  website: string | null
  description: string | null
  driverCount: number
  nextEvent: { name: string; date: string } | null
}

function fmtDate(d: string) {
  return new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default function TracksSearch({
  tracks,
  surfaceLabel,
  shapeLabel,
}: {
  tracks: TrackRow[]
  surfaceLabel: Record<string, string>
  shapeLabel: Record<string, string>
}) {
  const [query, setQuery] = useState('')

  const filtered = query.trim()
    ? tracks.filter(t => {
        const q = query.toLowerCase()
        return (
          t.name.toLowerCase().includes(q) ||
          (t.city ?? '').toLowerCase().includes(q) ||
          (t.state ?? '').toLowerCase().includes(q)
        )
      })
    : tracks

  return (
    <div>
      {/* Search bar */}
      <div className="mb-8 max-w-lg">
        <div className="relative">
          <svg
            className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 pointer-events-none"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search by track name, city, or state…"
            className="w-full bg-zinc-900 border border-zinc-800 focus:border-[#E8651A]/50 rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none transition-colors"
          />
        </div>
      </div>

      {/* Results count */}
      {query && (
        <p className="text-xs text-zinc-600 mb-6">
          {filtered.length} {filtered.length === 1 ? 'track' : 'tracks'} matching &ldquo;{query}&rdquo;
        </p>
      )}

      {filtered.length === 0 ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl px-6 py-16 text-center">
          <p className="text-zinc-500 text-sm">
            {query ? `No tracks match "${query}"` : 'No tracks yet. Check back soon.'}
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(track => (
            <a
              key={track.id}
              href={`/${track.slug}`}
              className="group block bg-zinc-900 border border-zinc-800 hover:border-zinc-600 rounded-2xl p-6 transition-all hover:shadow-lg"
              style={{ borderLeftWidth: 3, borderLeftColor: track.color }}
            >
              {/* Track name + location */}
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex-1 min-w-0">
                  <h3 className="font-black text-white text-lg leading-tight truncate group-hover:text-[#E8651A] transition-colors">
                    {track.name}
                  </h3>
                  {(track.city || track.state) && (
                    <p className="text-sm text-zinc-500 mt-1">
                      {[track.city, track.state].filter(Boolean).join(', ')}
                    </p>
                  )}
                </div>
                {/* Color dot */}
                <div
                  className="w-3 h-3 rounded-full flex-shrink-0 mt-1.5"
                  style={{ backgroundColor: track.color }}
                />
              </div>

              {/* Tags */}
              <div className="flex flex-wrap gap-1.5 mb-4">
                {track.surface && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400">
                    {surfaceLabel[track.surface] ?? track.surface}
                  </span>
                )}
                {track.shape && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400">
                    {shapeLabel[track.shape] ?? track.shape}
                  </span>
                )}
                {track.driverCount > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400">
                    {track.driverCount} drivers
                  </span>
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between text-xs pt-3 border-t border-zinc-800">
                {track.nextEvent ? (
                  <span className="font-semibold" style={{ color: track.color }}>
                    Next: {fmtDate(track.nextEvent.date)}
                  </span>
                ) : (
                  <span className="text-zinc-600">No upcoming events</span>
                )}
                <span className="text-zinc-600 group-hover:text-zinc-400 transition-colors">
                  View Track →
                </span>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
