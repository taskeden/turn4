'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { formatDateShort, getPositionSuffix } from '@/lib/utils'
import type { ResultRow } from './page'
import { editResult, recomputeStandingsAdmin } from '@/app/actions/admin-privileged'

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

// ─── Inline Edit Form ─────────────────────────────────────────────────────────

function InlineEditForm({
  result,
  onClose,
}: {
  result: ResultRow
  onClose: () => void
}) {
  const [pos, setPos] = useState(String(result.finishing_position ?? ''))
  const [pts, setPts] = useState(String(result.points_earned ?? ''))
  const [isOfficial, setIsOfficial] = useState(result.is_official ?? false)
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const tenantId = result.events?.tenant_id ?? ''

  const handleSave = () => {
    setError(null)
    startTransition(async () => {
      const fields: { finishing_position?: number; points_earned?: number; is_official?: boolean } = {}
      if (pos !== '') fields.finishing_position = parseInt(pos, 10)
      if (pts !== '') fields.points_earned = parseFloat(pts)
      fields.is_official = isOfficial

      const editRes = await editResult(result.id, fields)
      if (editRes.error) { setError(editRes.error); return }

      if (tenantId) {
        await recomputeStandingsAdmin(tenantId)
      }
      setSuccess(true)
      setTimeout(onClose, 800)
    })
  }

  return (
    <td colSpan={6} className="px-6 py-4 bg-zinc-800/40">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Finishing Position</label>
          <input
            type="number"
            value={pos}
            onChange={e => setPos(e.target.value)}
            className="w-24 bg-zinc-900 border border-zinc-700 rounded px-2 py-1.5 text-sm text-white focus:outline-none focus:border-[#ff5a1f] transition-colors"
            min={1}
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Points Earned</label>
          <input
            type="number"
            value={pts}
            onChange={e => setPts(e.target.value)}
            className="w-24 bg-zinc-900 border border-zinc-700 rounded px-2 py-1.5 text-sm text-white focus:outline-none focus:border-[#ff5a1f] transition-colors"
          />
        </div>
        <div className="flex items-center gap-2 pb-1">
          <input
            type="checkbox"
            id={`official-${result.id}`}
            checked={isOfficial}
            onChange={e => setIsOfficial(e.target.checked)}
            className="w-4 h-4 rounded border-zinc-600 bg-zinc-800 accent-[#ff5a1f]"
          />
          <label htmlFor={`official-${result.id}`} className="text-sm text-zinc-300">Official</label>
        </div>
        <div className="flex items-center gap-2 pb-1">
          {error && <p className="text-xs text-red-400">{error}</p>}
          {success && <p className="text-xs text-green-400">Saved!</p>}
          <button
            onClick={handleSave}
            disabled={isPending}
            className="px-4 py-1.5 bg-[#ff5a1f] text-black text-xs font-black rounded hover:brightness-110 transition-all disabled:opacity-50"
          >
            {isPending ? 'Saving…' : 'Save'}
          </button>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-zinc-800 text-zinc-400 text-xs font-bold rounded hover:bg-zinc-700 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </td>
  )
}

// ─── Component ────────────────────────────────────────────────────────────────

interface ResultsTableProps {
  results: ResultRow[]
  totalResults: number
  officialResults: number
}

export function ResultsTable({ results, totalResults, officialResults }: ResultsTableProps) {
  const [search, setSearch] = useState('')
  const [raceTypeFilter, setRaceTypeFilter] = useState<RaceTypeFilter>('all')
  const [editingId, setEditingId] = useState<string | null>(null)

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
          <p className="text-zinc-500 text-sm mt-1">Browse, audit, and correct official race results from every track on the network.</p>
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
                  ? 'bg-[#ff5a1f] text-black'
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
                <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Edit</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((result) => {
                const isEditing = editingId === result.id
                if (isEditing) {
                  return (
                    <tr key={result.id} className="border-b border-zinc-800/60 bg-zinc-800/20">
                      <InlineEditForm
                        result={result}
                        onClose={() => setEditingId(null)}
                      />
                    </tr>
                  )
                }

                const trackColor = result.events?.tenants?.primary_color ?? '#52525b'
                const trackName = result.events?.tenants?.name ?? '—'
                const eventName = result.events?.name ?? '—'
                const eventDate = result.events?.event_date ?? null
                const raceType = result.races?.race_type ?? ''
                const position = result.finishing_position
                const driverFirst = result.drivers?.first_name ?? ''
                const driverLast = result.drivers?.last_name ?? ''
                const driverName = [driverFirst, driverLast].filter(Boolean).join(' ') || '—'

                return (
                  <tr key={result.id} className="border-b border-zinc-800/60 hover:bg-zinc-800/30 transition-colors">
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
                    {/* Edit button */}
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => setEditingId(result.id)}
                        className="text-xs font-bold text-zinc-500 hover:text-[#ff5a1f] transition-colors px-2 py-1 rounded hover:bg-[#ff5a1f]/10"
                      >
                        Edit
                      </button>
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
          Showing {filtered.length.toLocaleString()} of {results.length.toLocaleString()} results
          {search && ` matching "${search}"`}
          {raceTypeFilter !== 'all' && ` · ${formatRaceType(raceTypeFilter)} races only`}
        </p>
      )}
    </div>
  )
}
