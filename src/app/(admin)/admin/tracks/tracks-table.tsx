'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { formatDateShort } from '@/lib/utils'
import type { TrackRow } from './page'
import { startImpersonation } from '@/app/actions/impersonate'

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  )
}

export function TracksTable({ tracks }: { tracks: TrackRow[] }) {
  const [search, setSearch] = useState('')
  const [pending, startTransition] = useTransition()
  const [impersonatingId, setImpersonatingId] = useState<string | null>(null)

  function handleImpersonate(trackId: string) {
    setImpersonatingId(trackId)
    startTransition(() => startImpersonation(trackId))
  }

  const filtered = tracks.filter((t) => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      t.name.toLowerCase().includes(q) ||
      (t.city ?? '').toLowerCase().includes(q) ||
      (t.state ?? '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
          <h1 className="text-3xl font-black text-white tracking-tight">Tracks</h1>
          <p className="text-zinc-500 text-sm mt-1">{tracks.length.toLocaleString()} tracks on the platform</p>
        </div>
        <Link
          href="/onboarding"
          className="flex items-center gap-2 px-4 py-2.5 bg-[#22C55E] hover:bg-[#16a34a] text-black text-sm font-bold rounded-lg transition-colors flex-shrink-0 mt-1"
        >
          + Add Track
        </Link>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 pointer-events-none" />
        <input
          type="text"
          placeholder="Search by name, city, or state..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-lg text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors"
        />
      </div>

      {/* Table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-zinc-500 text-sm font-medium">No tracks found</p>
            <p className="text-zinc-600 text-xs mt-1">
              {search ? 'Try adjusting your search.' : 'No tracks have been added yet.'}
            </p>
            {!search && (
              <Link
                href="/onboarding"
                className="inline-block mt-4 px-4 py-2 bg-[#22C55E] hover:bg-[#16a34a] text-black text-sm font-bold rounded-lg transition-colors"
              >
                Add First Track
              </Link>
            )}
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-800">
                <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">
                  Name
                </th>
                <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">
                  Location
                </th>
                <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">
                  Status
                </th>
                <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">
                  Drivers
                </th>
                <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">
                  Events Run
                </th>
                <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">
                  Last Active
                </th>
                <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {filtered.map((track) => (
                <tr key={track.id} className="hover:bg-zinc-800/30 transition-colors">
                  <td className="px-6 py-4">
                    <p className="text-sm font-semibold text-white">{track.name}</p>
                    <p className="text-xs text-zinc-600 font-mono mt-0.5">{track.slug}</p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="text-sm text-zinc-400">
                      {[track.city, track.state].filter(Boolean).join(', ') || '—'}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    {track.is_active ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#22C55E] bg-[#22C55E]/10 border border-[#22C55E]/20 px-2 py-0.5 rounded">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-500 bg-zinc-800 border border-zinc-700 px-2 py-0.5 rounded">
                        <span className="w-1.5 h-1.5 rounded-full bg-zinc-600" />
                        Inactive
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-4 text-right">
                    <span className="text-sm font-bold text-white tabular-nums">
                      {track.driverCount.toLocaleString()}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-right">
                    <span className="text-sm font-bold text-white tabular-nums">
                      {track.eventsRun.toLocaleString()}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-right">
                    <span className="text-sm text-zinc-500">
                      {track.lastEventDate ? formatDateShort(track.lastEventDate) : '—'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <Link
                        href={`/${track.slug}`}
                        className="text-xs font-semibold text-zinc-400 hover:text-white transition-colors"
                      >
                        View →
                      </Link>
                      <button
                        onClick={() => handleImpersonate(track.id)}
                        disabled={pending && impersonatingId === track.id}
                        className="text-xs font-semibold text-amber-400 hover:text-amber-300 transition-colors disabled:opacity-50"
                      >
                        {pending && impersonatingId === track.id ? 'Loading…' : 'Impersonate →'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {filtered.length > 0 && (
        <p className="text-xs text-zinc-600">
          Showing {filtered.length} of {tracks.length} tracks
          {search && ` matching "${search}"`}
        </p>
      )}
    </div>
  )
}
