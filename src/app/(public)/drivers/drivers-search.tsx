'use client'

import { useState } from 'react'
import { FollowButton } from '@/components/public/follow-button'

interface DriverRow {
  id: string
  firstName: string
  lastName: string
  city: string | null
  state: string | null
  avatarUrl: string | null
  numberGraphicUrl?: string | null
  carNumber: string
  carColor: string
  profileColor?: string
  starts: number
  wins: number
  followerCount: number
  isFollowing: boolean
}

export default function DriversSearch({
  drivers,
  userId,
}: {
  drivers: DriverRow[]
  userId: string | null
}) {
  const [query, setQuery] = useState('')

  const filtered = query.trim()
    ? drivers.filter(d => {
        const q = query.toLowerCase()
        const name = `${d.firstName} ${d.lastName}`.toLowerCase()
        return name.includes(q) || d.carNumber.toLowerCase().includes(q)
      })
    : drivers

  return (
    <div>
      {/* Search bar */}
      <div className="mb-8 max-w-lg">
        <div className="relative">
          <svg
            className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 pointer-events-none"
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search by name or kart number…"
            className="w-full bg-zinc-900 border border-zinc-800 focus:border-[#E8651A]/50 rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none transition-colors"
          />
        </div>
      </div>

      {query && (
        <p className="text-xs text-zinc-600 mb-6">
          {filtered.length} {filtered.length === 1 ? 'driver' : 'drivers'} matching &ldquo;{query}&rdquo;
        </p>
      )}

      {filtered.length === 0 ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl px-6 py-16 text-center">
          <p className="text-zinc-500 text-sm">
            {query ? `No drivers match "${query}"` : 'No drivers yet.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filtered.map(d => {
            const location = [d.city, d.state].filter(Boolean).join(', ')

            return (
              <div
                key={d.id}
                className="group bg-zinc-900 border border-zinc-800 hover:border-zinc-600 rounded-2xl overflow-hidden transition-all hover:scale-[1.02] hover:shadow-lg"
              >
                <a href={`/drivers/${d.id}`} className="block">
                  {/* Car number hero */}
                  <div
                    className="h-24 flex items-center justify-center relative overflow-hidden"
                    style={{ backgroundColor: `${d.profileColor ?? d.carColor}0A` }}
                  >
                    {d.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={d.avatarUrl}
                        alt={`${d.firstName} ${d.lastName}`}
                        className="w-full h-full object-cover absolute inset-0"
                      />
                    ) : null}
                    {d.numberGraphicUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={d.numberGraphicUrl}
                        alt={`#${d.carNumber}`}
                        className="h-14 w-auto relative z-10 drop-shadow-lg"
                      />
                    ) : (
                      <div
                        className={`text-4xl font-black tabular-nums relative z-10 ${d.avatarUrl ? 'drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]' : ''}`}
                        style={{ color: d.avatarUrl ? 'white' : (d.profileColor ?? d.carColor) }}
                      >
                        {d.carNumber}
                      </div>
                    )}
                    {!d.avatarUrl && !d.numberGraphicUrl && (
                      <div
                        className="absolute inset-0 opacity-5"
                        style={{ background: `radial-gradient(ellipse at center, ${d.profileColor ?? d.carColor}, transparent 70%)` }}
                      />
                    )}
                  </div>

                  {/* Info */}
                  <div className="px-3 pt-3 pb-2 border-t border-zinc-800">
                    <p className="font-bold text-white text-sm leading-tight truncate group-hover:text-[#E8651A] transition-colors">
                      {d.firstName} {d.lastName}
                    </p>
                    {location && (
                      <p className="text-[11px] text-zinc-600 mt-0.5 truncate">{location}</p>
                    )}
                    <div className="flex items-center gap-2 mt-1.5">
                      {d.starts > 0 && (
                        <span className="text-[10px] text-zinc-500">
                          <span className="text-zinc-400 font-semibold">{d.starts}</span> starts
                        </span>
                      )}
                      {d.wins > 0 && (
                        <span className="text-[10px] text-yellow-500 font-semibold">
                          {d.wins} {d.wins === 1 ? 'win' : 'wins'}
                        </span>
                      )}
                    </div>
                  </div>
                </a>

                {/* Follow button */}
                <div className="px-3 pb-3">
                  <FollowButton
                    type="driver"
                    id={d.id}
                    userId={userId}
                    initialIsFollowing={d.isFollowing}
                    initialCount={d.followerCount}
                    compact
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
