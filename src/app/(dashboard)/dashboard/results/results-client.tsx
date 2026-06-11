'use client'

import { useState, useTransition } from 'react'
import { editResultPromoter, setEventResultsOfficial } from '@/app/actions/results-edit'

interface ResultRow {
  id: string
  finishing_position: number | null
  points_earned: number | null
  is_official: boolean
  status: string | null
  driverName: string
  carNumber: string | null
  carColor: string | null
  raceType: string
  raceLabel: string
}

interface EventRow {
  id: string
  name: string
  event_date: string
}

interface Props {
  events: EventRow[]
  resultsByEvent: Record<string, ResultRow[]>
}

const RACE_ORDER = ['feature', 'b_main', 'heat']

function groupByRace(results: ResultRow[]) {
  const map = new Map<string, ResultRow[]>()
  for (const r of results) {
    const key = r.raceType
    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(r)
  }
  const sorted: Array<[string, ResultRow[]]> = []
  for (const key of RACE_ORDER) {
    if (map.has(key)) sorted.push([key, map.get(key)!])
  }
  for (const [key, rows] of map) {
    if (!RACE_ORDER.includes(key)) sorted.push([key, rows])
  }
  return sorted
}

function EditRow({
  result,
  onSaved,
}: {
  result: ResultRow
  onSaved: (updated: Partial<ResultRow>) => void
}) {
  const [editing, setEditing] = useState(false)
  const [pos, setPos] = useState(String(result.finishing_position ?? ''))
  const [pts, setPts] = useState(String(result.points_earned ?? ''))
  const [pending, startTransition] = useTransition()
  const [err, setErr] = useState<string | null>(null)

  function handleSave() {
    setErr(null)
    startTransition(async () => {
      const fields: { finishing_position?: number; points_earned?: number } = {}
      const posNum = parseInt(pos)
      const ptsNum = parseFloat(pts)
      if (!isNaN(posNum) && posNum !== result.finishing_position) fields.finishing_position = posNum
      if (!isNaN(ptsNum) && ptsNum !== result.points_earned) fields.points_earned = ptsNum
      if (Object.keys(fields).length === 0) { setEditing(false); return }
      const res = await editResultPromoter(result.id, fields)
      if (res.error) { setErr(res.error); return }
      onSaved(fields)
      setEditing(false)
    })
  }

  if (!editing) {
    return (
      <div className="flex items-center gap-3 px-4 py-3 hover:bg-white/[0.02] group">
        <span className="w-7 text-center font-black text-white tabular-nums text-sm flex-shrink-0">
          {result.finishing_position ?? '—'}
        </span>
        {result.carNumber ? (
          <span
            className="inline-flex items-center justify-center min-w-[2rem] px-1.5 py-0.5 rounded text-xs font-black border flex-shrink-0"
            style={{ color: result.carColor ?? '#E8651A', borderColor: `${result.carColor ?? '#E8651A'}40`, background: `${result.carColor ?? '#E8651A'}12` }}
          >
            {result.carNumber}
          </span>
        ) : null}
        <span className="flex-1 text-sm text-white truncate">{result.driverName}</span>
        <span className="text-xs text-zinc-500 tabular-nums w-16 text-right">{result.points_earned ?? '—'} pts</span>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
          result.is_official ? 'bg-green-950/60 text-green-400 border border-green-900/40' : 'bg-zinc-800 text-zinc-500 border border-zinc-700'
        }`}>
          {result.is_official ? 'Official' : 'Unofficial'}
        </span>
        <button
          onClick={() => setEditing(true)}
          className="opacity-0 group-hover:opacity-100 transition-opacity text-xs font-semibold text-[#E8651A] hover:text-white ml-2 flex-shrink-0"
        >
          Edit
        </button>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2 px-4 py-2.5 bg-zinc-800/60 border-l-2 border-[#E8651A]">
      <div className="flex items-center gap-1 flex-shrink-0">
        <label className="text-[10px] text-zinc-500">Pos</label>
        <input
          type="number"
          min={1}
          value={pos}
          onChange={e => setPos(e.target.value)}
          className="w-14 rounded bg-zinc-700 border border-zinc-600 px-2 py-1 text-sm text-white font-bold text-center focus:outline-none focus:ring-1 focus:ring-[#E8651A]"
        />
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        <label className="text-[10px] text-zinc-500">Pts</label>
        <input
          type="number"
          min={0}
          step={1}
          value={pts}
          onChange={e => setPts(e.target.value)}
          className="w-16 rounded bg-zinc-700 border border-zinc-600 px-2 py-1 text-sm text-white text-center focus:outline-none focus:ring-1 focus:ring-[#E8651A]"
        />
      </div>
      <span className="flex-1 text-sm text-zinc-400 truncate ml-1">{result.driverName}</span>
      {err && <span className="text-xs text-red-400">{err}</span>}
      <button
        onClick={handleSave}
        disabled={pending}
        className="text-xs font-bold bg-[#E8651A] text-white px-2.5 py-1 rounded hover:brightness-110 disabled:opacity-50 flex-shrink-0"
      >
        {pending ? '…' : 'Save'}
      </button>
      <button
        onClick={() => { setEditing(false); setErr(null) }}
        className="text-xs text-zinc-500 hover:text-white flex-shrink-0"
      >
        Cancel
      </button>
    </div>
  )
}

export function ResultsClient({ events, resultsByEvent }: Props) {
  const [selectedEventId, setSelectedEventId] = useState<string | null>(events[0]?.id ?? null)
  const [results, setResults] = useState<Record<string, ResultRow[]>>(() => ({
    ...resultsByEvent,
  }))
  const [officialPending, startOfficial] = useTransition()
  const [officialMsg, setOfficialMsg] = useState<string | null>(null)

  const selectedResults = selectedEventId ? (results[selectedEventId] ?? []) : []
  const grouped = groupByRace(selectedResults)
  const hasUnofficial = selectedResults.some(r => !r.is_official)

  function handleSaved(resultId: string, updated: Partial<ResultRow>) {
    setResults(prev => {
      const updated2: Record<string, ResultRow[]> = {}
      for (const [eid, rows] of Object.entries(prev)) {
        updated2[eid] = rows.map(r => r.id === resultId ? { ...r, ...updated } : r)
      }
      return updated2
    })
  }

  function handleMarkOfficial() {
    if (!selectedEventId) return
    setOfficialMsg(null)
    startOfficial(async () => {
      const res = await setEventResultsOfficial(selectedEventId)
      if (res.error) {
        setOfficialMsg(`Error: ${res.error}`)
      } else {
        setOfficialMsg('Results marked official. Standings recomputed.')
        setResults(prev => ({
          ...prev,
          [selectedEventId]: (prev[selectedEventId] ?? []).map(r => ({ ...r, is_official: true })),
        }))
      }
    })
  }

  if (events.length === 0) {
    return (
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-12 text-center">
        <p className="text-zinc-500 text-sm">No completed events with results yet.</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* Event list */}
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-white/[0.06]">
          <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Events</h2>
        </div>
        <div className="divide-y divide-white/[0.04]">
          {events.map(event => {
            const d = new Date(`${event.event_date}T12:00:00`)
            const isSelected = event.id === selectedEventId
            const eventResults = results[event.id] ?? []
            const hasUnoff = eventResults.some(r => !r.is_official)
            return (
              <button
                key={event.id}
                onClick={() => setSelectedEventId(event.id)}
                className={`w-full text-left px-4 py-3.5 hover:bg-white/[0.03] transition-colors flex items-start gap-3 ${isSelected ? 'bg-[#E8651A]/10' : ''}`}
              >
                <div className="text-center w-8 flex-shrink-0">
                  <div className="text-[9px] font-bold text-zinc-600 tracking-wider uppercase leading-none">
                    {d.toLocaleDateString('en-US', { month: 'short' })}
                  </div>
                  <div className="text-xl font-black leading-tight" style={{ color: isSelected ? '#E8651A' : '#fff' }}>
                    {d.getDate()}
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-semibold truncate ${isSelected ? 'text-white' : 'text-zinc-300'}`}>
                    {event.name}
                  </p>
                  <p className="text-[10px] text-zinc-600 mt-0.5">
                    {eventResults.length} results
                    {hasUnoff && (
                      <span className="ml-1.5 text-yellow-500">• unofficial</span>
                    )}
                  </p>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Results panel */}
      <div className="lg:col-span-3 space-y-4">
        {selectedEventId && (
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-black text-white">
                {events.find(e => e.id === selectedEventId)?.name}
              </h2>
              {officialMsg && (
                <p className={`text-sm mt-1 ${officialMsg.startsWith('Error') ? 'text-red-400' : 'text-green-400'}`}>
                  {officialMsg}
                </p>
              )}
            </div>
            {hasUnofficial && (
              <button
                onClick={handleMarkOfficial}
                disabled={officialPending}
                className="flex items-center gap-2 bg-green-900/60 hover:bg-green-800/60 border border-green-900/40 text-green-300 font-bold px-4 py-2 rounded-xl text-sm transition-colors disabled:opacity-50 flex-shrink-0"
              >
                {officialPending ? (
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4} />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                )}
                Mark All Official + Recompute Standings
              </button>
            )}
          </div>
        )}

        {grouped.length === 0 && (
          <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-10 text-center">
            <p className="text-zinc-500 text-sm">No results recorded for this event.</p>
          </div>
        )}

        {grouped.map(([raceType, rows]) => (
          <div key={raceType} className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-white/[0.06] flex items-center gap-2">
              <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
                {rows[0]?.raceLabel ?? raceType}
              </h3>
              <span className="text-[10px] text-zinc-600">({rows.length} finishers)</span>
            </div>
            <div className="divide-y divide-white/[0.03]">
              {rows
                .slice()
                .sort((a, b) => (a.finishing_position ?? 99) - (b.finishing_position ?? 99))
                .map(result => (
                  <EditRow
                    key={result.id}
                    result={result}
                    onSaved={updated => handleSaved(result.id, updated)}
                  />
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
