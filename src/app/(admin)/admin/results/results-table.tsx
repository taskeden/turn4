'use client'

import { useState } from 'react'
import Link from 'next/link'
import { formatDateShort, getPositionSuffix } from '@/lib/utils'
import type { ResultRow } from './page'

// ─── Helpers ──────────────────────────────────────────────────────────────────

const RACE_TYPE_LABELS: Record<string, string> = {
  feature: 'Feature',
  heat: 'Heat',
  qualifier: 'Qualifier',
  practice: 'Practice',
}

function formatRaceType(raceType: string): string {
  return RACE_TYPE_LABELS[raceType] ?? raceType.charAt(0).toUpperCase() + raceType.slice(1)
}

function formatPayout(amount: number | null): string | null {
  if (amount == null) return null
  return `$${amount.toLocaleString()}`
}

// ─── Icons ────────────────────────────────────────────────────────────────────

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  )
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({ label, value, sub }: { label: string; value: number; sub: string }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
      <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-2">{label}</p>
      <p className="text-3xl font-black text-white tabular-nums">{value.toLocaleString()}</p>
      <p className="text-xs text-zinc-600 mt-1">{sub}</p>
    </div>
  )
}

// ─── Race Type Badge ──────────────────────────────────────────────────────────

const RACE_TYPE_STYLES: Record<string, string> = {
  feature: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
  heat: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  qualifier: 'text-purple-400 bg-purple-400/10 border-purple-400/20',
  practice: 'text-zinc-400 bg-zinc-400/10 border-zinc-700',
}

function RaceTypeBadge({ raceType }: { raceType: string }) {
  const style = RACE_TYPE_STYLES[raceType] ?? 'text-zinc-400 bg-zinc-800 border-zinc-700'
  return (
    <span className={`inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${style}`}>
      {formatRaceType(raceType)}
    </span>
  )
}

// ─── Filter Tabs ──────────────────────────────────────────────────────────────

type RaceTypeFilter = 'all' | 'feature' | 'heat' | 'qualifier'

const FILTER_OPTIONS: { value: RaceTypeFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'feature', label: 'Feature' },
  { value: 'heat', label: 'Heat' },
  { value: 'qualifier', label: 'Qualifier' },
]

// ─── Component ────────────────────────────────────────────────────────────────

interface ResultsTableProps {
  results: ResultRow[]
  totalResults: number
  officialResults: number
}

export function ResultsTable({ results, totalResults, officialResults }: ResultsTableProps) {
  const [search, setSearch] = useState('')
  const [raceTypeFilter, setRaceTypeFilter] = useState<RaceTypeFilter>('all')

  const filtered = results.filter((r) => {
    if (raceTypeFilter !== 'all') {
      const rt = r.races?.race_type ?? ''
      if (rt !== raceTypeFilter) return false
    }
    if (search) {
      const q = search.toLowerCase()
      const driverName = [r.drivers?.first_name, r.drivers?.last_name].filter(Boolean).join(' ').toLowerCase()
      const trackName = (r.events?.tenants?.name ?? '').toLowerCase()
      if (!driverName.includes(q) && !trackName.includes(q)) return false
    }
    return true
  })

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
          <h1 className="text-3xl font-black text-white tracking-tight">Race Results</h1>
          <p className="text-zinc-500 text-sm mt-1">Browse and audit official race results from every track on the network.</p>
        </div>
        <Link
          href="/admin"
          className="flex-shrink-0 mt-1 inline-flex items-center gap-2 text-sm text-zinc-500 hover:text-white transition-colors"
        >
          ← Back to Overview
        </Link>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Results" value={totalResults} sub="all result entries" />
        <StatCard label="Official Results" value={officialResults} sub="verified and finalized" />
        <StatCard label="Showing" value={filtered.length} sub="after current filters" />
        <StatCard label="Loaded" value={results.length} sub="most recent official" />
      </div>

      {/* Search + filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <div className="relative w-full max-w-sm">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 pointer-events-none" />
          <input
            type="text"
            placeholder="Search driver or track..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-lg text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors"
          />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setRaceTypeFilter(opt.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                raceTypeFilter === opt.value
                  ? 'bg-[#22C55E] text-black'
                  : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-600'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-zinc-500 text-sm font-medium">No official results recorded yet</p>
            <p className="text-zinc-600 text-xs mt-1">
              {search || raceTypeFilter !== 'all'
                ? 'Try adjusting your search or filters.'
                : 'Official results will appear here once tracks start recording race nights.'}
            </p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-800">
                <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Track</th>
                <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Event</th>
                <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Race Type</th>
                <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Position</th>
                <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Driver</th>
                <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Payout</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {filtered.map((result) => {
                const trackColor = result.events?.tenants?.primary_color ?? '#52525b'
                const trackName = result.events?.tenants?.name ?? '—'
                const eventName = result.events?.name ?? '—'
                const eventDate = result.events?.event_date ?? null
                const raceType = result.races?.race_type ?? ''
                const position = result.finishing_position
                const driverFirst = result.drivers?.first_name ?? ''
                const driverLast = result.drivers?.last_name ?? ''
                const driverName = [driverFirst, driverLast].filter(Boolean).join(' ') || '—'
                const payout = formatPayout(result.payout_amount)

                return (
                  <tr key={result.id} className="hover:bg-zinc-800/30 transition-colors">
                    {/* Track */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: trackColor }}
                        />
                        <span className="text-sm font-semibold text-white">{trackName}</span>
                      </div>
                    </td>
                    {/* Event */}
                    <td className="px-4 py-4">
                      <p className="text-sm text-zinc-300">{eventName}</p>
                      {eventDate && (
                        <p className="text-xs text-zinc-600 mt-0.5">{formatDateShort(eventDate)}</p>
                      )}
                    </td>
                    {/* Race type */}
                    <td className="px-4 py-4">
                      {raceType ? <RaceTypeBadge raceType={raceType} /> : <span className="text-zinc-600 text-sm">—</span>}
                    </td>
                    {/* Position */}
                    <td className="px-4 py-4">
                      {position != null ? (
                        <span className="text-sm font-bold text-white tabular-nums">
                          {getPositionSuffix(position)}
                        </span>
                      ) : (
                        <span className="text-zinc-600 text-sm">—</span>
                      )}
                    </td>
                    {/* Driver */}
                    <td className="px-4 py-4">
                      <span className="text-sm text-zinc-300">{driverName}</span>
                    </td>
                    {/* Payout */}
                    <td className="px-6 py-4 text-right">
                      {payout ? (
                        <span className="text-sm font-bold text-[#22C55E] tabular-nums">{payout}</span>
                      ) : (
                        <span className="text-zinc-600 text-sm">—</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {filtered.length > 0 && (
        <p className="text-xs text-zinc-600">
          Showing {filtered.length.toLocaleString()} of {results.length.toLocaleString()} official results
          {search && ` matching "${search}"`}
          {raceTypeFilter !== 'all' && ` · ${formatRaceType(raceTypeFilter)} races only`}
        </p>
      )}
    </div>
  )
}
