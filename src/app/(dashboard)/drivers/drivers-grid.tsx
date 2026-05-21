'use client'

import { useState } from 'react'

export interface DriverWithData {
  id: string
  first_name: string
  last_name: string
  city: string | null
  state: string | null
  avatar_url: string | null
  car_number: string
  car_color: string
  starts: number
  wins: number
  top5s: number
  top10s: number
}

export function DriversGrid({ drivers }: { drivers: DriverWithData[] }) {
  const [query, setQuery] = useState('')

  const filtered = query.trim()
    ? drivers.filter((d) => {
        const name = `${d.first_name} ${d.last_name}`.toLowerCase()
        const q = query.toLowerCase()
        return name.includes(q) || d.car_number.includes(q)
      })
    : drivers

  return (
    <div>
      {/* Search bar */}
      <div className="mb-5">
        <div className="relative">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 pointer-events-none"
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
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or car number…"
            className="w-full bg-zinc-900/50 border border-white/[0.06] rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/[0.15] transition-colors"
          />
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl px-6 py-16 text-center">
          <p className="text-zinc-500 text-sm">
            {query ? 'No drivers match your search.' : 'No drivers registered yet.'}
          </p>
          {!query && (
            <p className="text-zinc-600 text-xs mt-2">
              Add a driver manually — they&apos;ll also be created automatically from race-night entries.
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filtered.map((driver) => {
            const initials = `${driver.first_name[0] ?? ''}${driver.last_name[0] ?? ''}`
            const location = [driver.city, driver.state].filter(Boolean).join(', ')

            return (
              <a
                key={driver.id}
                href={`/drivers/${driver.id}`}
                className="bg-zinc-900/50 border border-white/[0.06] hover:border-white/[0.12] rounded-2xl p-5 flex items-center gap-4 transition-all group"
              >
                {/* Car number */}
                <div className="w-14 text-center flex-shrink-0">
                  <p className="text-[10px] font-bold text-zinc-700 uppercase tracking-widest leading-none mb-0.5">#</p>
                  <p
                    className="text-3xl font-black leading-none"
                    style={{ color: driver.car_color }}
                  >
                    {driver.car_number}
                  </p>
                </div>

                {/* Divider */}
                <div className="w-px h-12 bg-white/[0.06] flex-shrink-0" />

                {/* Avatar */}
                <div className="w-10 h-10 rounded-full bg-zinc-800 border border-white/[0.06] flex items-center justify-center flex-shrink-0 text-sm font-bold text-zinc-300 overflow-hidden">
                  {driver.avatar_url ? (
                    <img src={driver.avatar_url} alt={initials} className="w-full h-full object-cover" />
                  ) : (
                    initials
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white truncate">
                    {driver.first_name} {driver.last_name}
                  </p>
                  {location && (
                    <p className="text-xs text-zinc-500 mt-0.5 truncate">{location}</p>
                  )}
                  <div className="flex gap-3 mt-1.5">
                    <span className="text-xs text-zinc-600">
                      <span className="text-zinc-400 font-semibold">{driver.starts}</span> starts
                    </span>
                    {driver.wins > 0 && (
                      <span className="text-xs text-zinc-600">
                        <span className="text-yellow-400 font-semibold">{driver.wins}</span> W
                      </span>
                    )}
                  </div>
                </div>

                {/* Chevron */}
                <svg
                  className="w-4 h-4 text-zinc-700 group-hover:text-zinc-500 flex-shrink-0 transition-colors"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                </svg>
              </a>
            )
          })}
        </div>
      )}
    </div>
  )
}
