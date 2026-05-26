'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { DriverRow } from './page'

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  )
}

function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
    </svg>
  )
}

interface TrackOption {
  name: string
  slug: string
}

interface Props {
  drivers: DriverRow[]
  trackOptions: TrackOption[]
}

export function DriversTable({ drivers, trackOptions }: Props) {
  const [search, setSearch] = useState('')
  const [trackFilter, setTrackFilter] = useState('')

  const filtered = drivers.filter((d) => {
    const fullName = `${d.firstName} ${d.lastName}`.toLowerCase()
    const q = search.toLowerCase()
    const matchesSearch =
      !search ||
      fullName.includes(q) ||
      (d.carNumber ?? '').toLowerCase().includes(q)

    const matchesTrack =
      !trackFilter ||
      d.trackSlug === trackFilter

    return matchesSearch && matchesTrack
  })

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Header */}
      <div>
        <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
        <h1 className="text-3xl font-black text-white tracking-tight">Drivers</h1>
        <p className="text-zinc-500 text-sm mt-1">{drivers.length.toLocaleString()} active drivers across the network</p>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by name or car #..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-lg text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors w-64"
          />
        </div>

        {trackOptions.length > 0 && (
          <div className="relative">
            <select
              value={trackFilter}
              onChange={(e) => setTrackFilter(e.target.value)}
              className="appearance-none pl-4 pr-9 py-2.5 bg-zinc-900 border border-zinc-800 rounded-lg text-sm text-white focus:outline-none focus:border-zinc-600 transition-colors cursor-pointer"
            >
              <option value="">All Tracks</option>
              {trackOptions.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.name}
                </option>
              ))}
            </select>
            <ChevronDownIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 pointer-events-none" />
          </div>
        )}

        {(search || trackFilter) && (
          <button
            onClick={() => { setSearch(''); setTrackFilter('') }}
            className="text-xs text-zinc-500 hover:text-white transition-colors underline underline-offset-2"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-zinc-500 text-sm font-medium">No drivers found</p>
            <p className="text-zinc-600 text-xs mt-1">
              {search || trackFilter ? 'Try adjusting your filters.' : 'No active drivers yet.'}
            </p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-800">
                <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">
                  Car #
                </th>
                <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">
                  Name
                </th>
                <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">
                  Home Track
                </th>
                <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">
                  Location
                </th>
                <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {filtered.map((driver) => (
                <tr key={driver.id} className="hover:bg-zinc-800/30 transition-colors">
                  <td className="px-6 py-4">
                    {driver.carNumber ? (
                      <div
                        className="inline-flex items-center justify-center min-w-[2.5rem] px-2 py-1 rounded font-black text-lg leading-none tabular-nums"
                        style={{
                          backgroundColor: driver.carColor ? `${driver.carColor}22` : 'rgb(39 39 42)',
                          color: driver.carColor ?? '#ffffff',
                          borderColor: driver.carColor ? `${driver.carColor}44` : 'rgb(63 63 70)',
                          borderWidth: 1,
                          borderStyle: 'solid',
                        }}
                      >
                        {driver.carNumber}
                      </div>
                    ) : (
                      <span className="text-zinc-600 text-sm">—</span>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    <p className="text-sm font-semibold text-white">
                      {driver.firstName} {driver.lastName}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    {driver.trackName && driver.trackSlug ? (
                      <Link
                        href={`/${driver.trackSlug}`}
                        className="text-sm text-zinc-400 hover:text-white transition-colors"
                      >
                        {driver.trackName}
                      </Link>
                    ) : (
                      <span className="text-sm text-zinc-600">—</span>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    <span className="text-sm text-zinc-500">
                      {[driver.hometown, driver.state].filter(Boolean).join(', ') || '—'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Link
                      href={`/driver/${driver.id}`}
                      className="text-xs font-semibold text-[#22C55E] hover:text-green-400 transition-colors"
                    >
                      View Profile →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {filtered.length > 0 && (
        <p className="text-xs text-zinc-600">
          Showing {filtered.length.toLocaleString()} of {drivers.length.toLocaleString()} drivers
          {(search || trackFilter) && ' (filtered)'}
        </p>
      )}
    </div>
  )
}
