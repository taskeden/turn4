'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'

interface SearchTrack {
  id: string
  name: string
  city: string | null
  state: string | null
  slug: string
}

interface SearchDriver {
  id: string
  name: string
  carNumber: string | null
  carColor: string
  trackName: string | null
  trackSlug: string | null
}

interface SearchResults {
  tracks: SearchTrack[]
  drivers: SearchDriver[]
}

export default function HomeSearch() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResults>({ tracks: [], drivers: [] })
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (query.length < 2) {
        setResults({ tracks: [], drivers: [] })
        setOpen(false)
        return
      }
      setLoading(true)
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`)
        const data: SearchResults = await res.json()
        setResults(data)
        setOpen(true)
      } catch {
        // silent
      } finally {
        setLoading(false)
      }
    }, 280)
    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  const hasResults = results.tracks.length > 0 || results.drivers.length > 0

  return (
    <div ref={containerRef} className="relative max-w-2xl mx-auto">
      <div className="relative">
        <div className="absolute left-5 top-1/2 -translate-y-1/2 pointer-events-none">
          {loading ? (
            <div className="w-5 h-5 border-2 border-zinc-600 border-t-[#ff5a1f] rounded-full animate-spin" />
          ) : (
            <svg className="w-5 h-5 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
          )}
        </div>
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onFocus={() => hasResults && setOpen(true)}
          placeholder="Search tracks, drivers..."
          className="w-full bg-zinc-900 border border-zinc-700 focus:border-[#ff5a1f] rounded-2xl pl-14 pr-6 py-5 text-white text-lg placeholder:text-zinc-600 outline-none transition-colors"
        />
      </div>

      {open && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-zinc-900 border border-zinc-700 rounded-2xl overflow-hidden shadow-2xl z-50">
          {!hasResults && query.length >= 2 && !loading && (
            <div className="px-6 py-8 text-center">
              <p className="text-zinc-400 text-sm">No results for &ldquo;{query}&rdquo;.</p>
              <p className="text-zinc-600 text-xs mt-1">Check back as more tracks join Turn4.</p>
            </div>
          )}

          {results.tracks.length > 0 && (
            <div>
              <div className="px-5 py-2.5 bg-[#111111]/50 border-b border-zinc-800">
                <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Tracks</span>
              </div>
              {results.tracks.map(track => (
                <button
                  key={track.id}
                  onClick={() => { router.push(`/${track.slug}`); setOpen(false); setQuery('') }}
                  className="w-full flex items-center gap-4 px-5 py-4 hover:bg-zinc-800 transition-colors text-left group"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#ff5a1f]/10 border border-[#ff5a1f]/20 flex items-center justify-center flex-shrink-0">
                    <svg className="w-4 h-4 text-[#ff5a1f]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <circle cx="12" cy="12" r="3" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-white text-sm">{track.name}</p>
                    {(track.city || track.state) && (
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {[track.city, track.state].filter(Boolean).join(', ')}
                      </p>
                    )}
                  </div>
                  <span className="text-xs text-zinc-600 group-hover:text-[#ff5a1f] transition-colors flex-shrink-0">View →</span>
                </button>
              ))}
            </div>
          )}

          {results.drivers.length > 0 && (
            <div className={results.tracks.length > 0 ? 'border-t border-zinc-800' : ''}>
              <div className="px-5 py-2.5 bg-[#111111]/50 border-b border-zinc-800">
                <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Drivers</span>
              </div>
              {results.drivers.map(driver => {
                const href = `/driver/${driver.id}`
                return (
                  <button
                    key={driver.id}
                    onClick={() => { router.push(href); setOpen(false); setQuery('') }}
                    className="w-full flex items-center gap-4 px-5 py-4 hover:bg-zinc-800 transition-colors text-left group"
                  >
                    {driver.carNumber ? (
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-xs font-black border"
                        style={{
                          color: driver.carColor,
                          borderColor: `${driver.carColor}50`,
                          backgroundColor: `${driver.carColor}15`,
                        }}
                      >
                        {driver.carNumber}
                      </div>
                    ) : (
                      <div className="w-9 h-9 rounded-xl bg-zinc-800 border border-zinc-700 flex-shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-white text-sm">{driver.name}</p>
                      {driver.trackName && (
                        <p className="text-xs text-zinc-500 mt-0.5">{driver.trackName}</p>
                      )}
                    </div>
                    <span className="text-xs text-zinc-600 group-hover:text-[#ff5a1f] transition-colors flex-shrink-0">View →</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
