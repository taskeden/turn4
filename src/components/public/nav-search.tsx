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

export default function NavSearch() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResults>({ tracks: [], drivers: [] })
  const [loading, setLoading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (query.length < 2) {
        setResults({ tracks: [], drivers: [] })
        return
      }
      setLoading(true)
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`)
        const data: SearchResults = await res.json()
        setResults(data)
      } catch {
        // silent
      } finally {
        setLoading(false)
      }
    }, 280)
    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
        setQuery('')
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  const hasResults = results.tracks.length > 0 || results.drivers.length > 0

  function navigate(href: string) {
    router.push(href)
    setOpen(false)
    setQuery('')
  }

  return (
    <div ref={containerRef} className="relative">
      {open ? (
        <div className="flex items-center gap-2">
          <div className="relative">
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search tracks, drivers..."
              className="w-52 sm:w-64 bg-zinc-900 border border-zinc-700 focus:border-[#E8651A] rounded-lg pl-3 pr-8 py-1.5 text-sm text-white placeholder:text-zinc-600 outline-none transition-colors"
            />
            {loading && (
              <div className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 border border-zinc-600 border-t-[#E8651A] rounded-full animate-spin" />
            )}
          </div>
          <button onClick={() => { setOpen(false); setQuery('') }} className="text-zinc-500 hover:text-white transition-colors flex-shrink-0">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-1.5 text-zinc-400 hover:text-white transition-colors text-sm font-medium"
          aria-label="Search"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          <span className="hidden sm:inline">Search</span>
        </button>
      )}

      {open && hasResults && (
        <div className="absolute top-full right-0 mt-1 w-72 bg-zinc-900 border border-zinc-700 rounded-xl overflow-hidden shadow-2xl z-[100]">
          {results.tracks.length > 0 && (
            <div>
              <div className="px-3 py-1.5 bg-black/40 border-b border-zinc-800">
                <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Tracks</span>
              </div>
              {results.tracks.slice(0, 3).map(track => (
                <button
                  key={track.id}
                  onClick={() => navigate(`/${track.slug}`)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-zinc-800 transition-colors text-left"
                >
                  <div className="w-6 h-6 rounded-md bg-[#E8651A]/10 border border-[#E8651A]/20 flex items-center justify-center flex-shrink-0">
                    <svg className="w-3 h-3 text-[#E8651A]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <circle cx="12" cy="12" r="3" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{track.name}</p>
                    {(track.city || track.state) && (
                      <p className="text-xs text-zinc-500 truncate">{[track.city, track.state].filter(Boolean).join(', ')}</p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}

          {results.drivers.length > 0 && (
            <div className={results.tracks.length > 0 ? 'border-t border-zinc-800' : ''}>
              <div className="px-3 py-1.5 bg-black/40 border-b border-zinc-800">
                <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Drivers</span>
              </div>
              {results.drivers.slice(0, 3).map(driver => (
                <button
                  key={driver.id}
                  onClick={() => navigate(`/driver/${driver.id}`)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-zinc-800 transition-colors text-left"
                >
                  {driver.carNumber ? (
                    <div
                      className="w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0 text-[10px] font-black border"
                      style={{ color: driver.carColor, borderColor: `${driver.carColor}50`, backgroundColor: `${driver.carColor}15` }}
                    >
                      {driver.carNumber}
                    </div>
                  ) : (
                    <div className="w-6 h-6 rounded-md bg-zinc-800 border border-zinc-700 flex-shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{driver.name}</p>
                    {driver.trackName && <p className="text-xs text-zinc-500 truncate">{driver.trackName}</p>}
                  </div>
                </button>
              ))}
            </div>
          )}

          {!hasResults && query.length >= 2 && !loading && (
            <div className="px-4 py-5 text-center">
              <p className="text-sm text-zinc-500">No results for &ldquo;{query}&rdquo;</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
