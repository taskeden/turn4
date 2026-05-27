'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'

interface RaceEntry {
  pos: number
  driverName: string
  carNumber: string
  carColor: string
}

interface LiveRace {
  eventName: string
  type: string | null
  lap: number
  total: number
  entries: RaceEntry[]
}

interface Props {
  tenantId: string
  tenantName: string
  tenantSlug: string
  initialRace: LiveRace | null
}

function raceTypeLabel(t: string | null) {
  if (!t) return 'Race'
  if (t === 'feature') return 'Feature Race'
  if (t === 'heat') return 'Heat Race'
  if (t === 'bmain') return 'B-Main'
  return t
}

export default function LiveLeaderboard({ tenantId, tenantName, tenantSlug, initialRace }: Props) {
  const [race, setRace] = useState<LiveRace | null>(initialRace)
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date())
  const [loading, setLoading] = useState(false)
  const fetchingRef = useRef(false)

  const fetchLive = useCallback(async () => {
    if (fetchingRef.current) return
    fetchingRef.current = true
    try {
      setLoading(true)
      const res = await fetch(`/api/live/${tenantId}`, { cache: 'no-store' })
      const data = await res.json()
      setRace(data.race ?? null)
      setLastUpdated(new Date())
    } catch {
      // silent
    } finally {
      setLoading(false)
      fetchingRef.current = false
    }
  }, [tenantId])

  useEffect(() => {
    // Supabase Realtime subscription — fires on any race/lineup change for this tenant
    const supabase = createClient()
    const channel = supabase
      .channel(`live-${tenantId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'races', filter: `tenant_id=eq.${tenantId}` }, () => {
        fetchLive()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lineups', filter: `tenant_id=eq.${tenantId}` }, () => {
        fetchLive()
      })
      .subscribe()

    // Fallback polling every 30s in case WebSocket drops
    const interval = setInterval(fetchLive, 30000)

    return () => {
      supabase.removeChannel(channel)
      clearInterval(interval)
    }
  }, [tenantId, fetchLive])

  if (!race) {
    return (
      <div className="flex flex-col items-center justify-center py-24 px-4 text-center">
        <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-5">
          <svg className="w-7 h-7 text-zinc-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 3l1.664 9.707A2 2 0 006.64 14h10.72a2 2 0 001.976-1.293L21 3M3 3h18M3 3l2.25 4.5" />
          </svg>
        </div>
        <h2 className="text-xl font-black text-white mb-2">No Race in Progress</h2>
        <p className="text-sm text-zinc-500 mb-6">No race currently running at {tenantName}.</p>
        <a href={`/${tenantSlug}`} className="text-sm font-bold text-[#E8651A] hover:text-green-400 transition-colors">
          ← Back to {tenantName}
        </a>
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto px-4 py-4">
      {/* Race header */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 mb-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 animate-pulse" />
            <span className="text-sm font-black text-yellow-400 uppercase tracking-widest">Live</span>
          </div>
          <span className="text-[11px] text-zinc-600 tabular-nums">
            {loading ? 'Updating...' : `Updated ${lastUpdated.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' })}`}
          </span>
        </div>
        <p className="font-black text-white text-base mb-1">{race.eventName}</p>
        <div className="flex items-center gap-3 text-sm">
          <span className="font-bold text-zinc-300">{raceTypeLabel(race.type)}</span>
          {race.total > 0 && (
            <span className="text-zinc-500">
              Lap <span className="font-black text-white tabular-nums">{race.lap}</span>
              <span className="mx-1 text-zinc-700">/</span>
              <span className="tabular-nums">{race.total}</span>
            </span>
          )}
        </div>
        {race.total > 0 && (
          <div className="mt-3 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-[#E8651A] transition-all duration-500"
              style={{ width: `${Math.min(100, (race.lap / race.total) * 100)}%` }}
            />
          </div>
        )}
      </div>

      {/* Running order */}
      {race.entries.length > 0 ? (
        <div className="space-y-2">
          {race.entries.map(entry => (
            <div
              key={entry.pos}
              className={`flex items-center gap-4 rounded-xl px-4 py-3.5 border transition-all ${
                entry.pos === 1
                  ? 'bg-yellow-950/20 border-yellow-900/40'
                  : entry.pos <= 3
                  ? 'bg-zinc-900 border-zinc-800'
                  : 'bg-zinc-900/50 border-zinc-800/50'
              }`}
            >
              <span className={`text-2xl font-black tabular-nums w-8 text-right flex-shrink-0 ${
                entry.pos === 1 ? 'text-yellow-400' : entry.pos <= 3 ? 'text-white' : 'text-zinc-500'
              }`}>
                {entry.pos}
              </span>
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black border flex-shrink-0"
                style={{
                  color: entry.carColor,
                  borderColor: `${entry.carColor}50`,
                  background: `${entry.carColor}15`,
                }}
              >
                {entry.carNumber}
              </div>
              <span className={`font-bold text-base flex-1 ${entry.pos <= 3 ? 'text-white' : 'text-zinc-300'}`}>
                {entry.driverName}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 text-center">
          <p className="text-sm text-zinc-500">Lineup loading...</p>
        </div>
      )}
    </div>
  )
}
