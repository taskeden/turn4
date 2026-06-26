'use client'

import { useState, useTransition, useRef } from 'react'
import {
  previewDriverImport,
  commitDriverImport,
  previewResultsImport,
  commitResultsImport,
  getLastColumnMap,
  type ColumnMap,
  type RawRow,
  type ImportPreview,
  type CommitResult,
} from '@/app/actions/import-bulk'

// ── Constants ─────────────────────────────────────────────────────────────────

type Mode = 'drivers' | 'events_results'
type Step = 1 | 2 | 3 | 4

const DRIVER_FIELDS = [
  { key: 'first_name', label: 'First Name', required: true },
  { key: 'last_name', label: 'Last Name', required: true },
  { key: 'car_number', label: 'Car Number', required: false },
  { key: 'car_color', label: 'Car Color', required: false },
  { key: 'city', label: 'City', required: false },
  { key: 'state', label: 'State', required: false },
  { key: 'claim_email', label: 'Claim Email', required: false },
]

const RESULTS_FIELDS = [
  { key: 'finishing_position', label: 'Finishing Position', required: true },
  { key: 'driver_first_name', label: 'Driver First Name', required: true },
  { key: 'driver_last_name', label: 'Driver Last Name', required: true },
  { key: 'car_number', label: 'Car Number', required: false },
  { key: 'laps_completed', label: 'Laps Completed', required: false },
  { key: 'points_earned', label: 'Points Earned', required: false },
]

const FIELD_ALIASES: Record<string, string[]> = {
  first_name: ['firstname', 'fname', 'first'],
  last_name: ['lastname', 'lname', 'last'],
  car_number: ['carnumber', 'car', 'number', 'num', 'kart', 'kartnum', 'no'],
  car_color: ['color', 'colour', 'carcolor', 'kartcolor'],
  city: ['city', 'hometown', 'town'],
  state: ['state', 'st'],
  claim_email: ['email', 'claimemail', 'driveremail'],
  driver_first_name: ['firstname', 'fname', 'first', 'driverfirst', 'driverfirstname'],
  driver_last_name: ['lastname', 'lname', 'last', 'driverlast', 'driverlastname'],
  finishing_position: ['position', 'pos', 'finish', 'finishingpos', 'place', 'finishing'],
  laps_completed: ['laps', 'lapscompleted', 'completed', 'lapsrun'],
  points_earned: ['points', 'pts', 'pointsearned', 'earned'],
}

const STEP_LABELS = ['Upload', 'Map Columns', 'Preview', 'Done']

// ── CSV parser ────────────────────────────────────────────────────────────────

function parseCSV(text: string): { headers: string[]; rows: RawRow[] } {
  const lines = text.trim().split(/\r?\n/)
  if (lines.length < 2) return { headers: [], rows: [] }

  function splitLine(line: string): string[] {
    const result: string[] = []
    let cur = ''
    let inQuote = false
    for (let i = 0; i < line.length; i++) {
      const c = line[i]
      if (c === '"') { inQuote = !inQuote }
      else if (c === ',' && !inQuote) { result.push(cur.trim()); cur = '' }
      else { cur += c }
    }
    result.push(cur.trim())
    return result
  }

  const headers = splitLine(lines[0])
  const rows = lines.slice(1)
    .map(line => {
      const vals = splitLine(line)
      const row: RawRow = {}
      headers.forEach((h, i) => { row[h] = vals[i] ?? '' })
      return row
    })
    .filter(r => Object.values(r).some(v => v !== ''))
  return { headers, rows }
}

// ── Auto-guess column mapping ─────────────────────────────────────────────────

function autoGuess(headers: string[], field: string): string {
  const norm = (s: string) => s.toLowerCase().replace(/[\s_#\-.'"]+/g, '')
  const normHeaders = headers.map(norm)
  const fieldNorm = norm(field)

  const exact = normHeaders.indexOf(fieldNorm)
  if (exact >= 0) return headers[exact]

  for (const alias of (FIELD_ALIASES[field] ?? [])) {
    const idx = normHeaders.indexOf(norm(alias))
    if (idx >= 0) return headers[idx]
  }
  return ''
}

function buildInitialMap(
  fields: { key: string }[],
  headers: string[],
  lastMap: ColumnMap | null,
): ColumnMap {
  const map: ColumnMap = {}
  for (const f of fields) {
    if (lastMap?.[f.key] && headers.includes(lastMap[f.key])) {
      map[f.key] = lastMap[f.key]
    } else {
      map[f.key] = autoGuess(headers, f.key)
    }
  }
  return map
}

// ── Progress bar ──────────────────────────────────────────────────────────────

function ProgressBar({ step }: { step: Step }) {
  return (
    <div className="flex items-center gap-1 mb-8">
      {STEP_LABELS.map((label, i) => {
        const num = (i + 1) as Step
        const done = step > num
        const active = step === num
        return (
          <div key={num} className="flex items-center gap-1">
            <div className={`flex items-center gap-2 ${active ? 'text-white' : done ? 'text-[#ff5a1f]' : 'text-zinc-600'}`}>
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black border-2 transition-all ${
                done ? 'bg-[#ff5a1f] border-[#ff5a1f] text-white'
                : active ? 'bg-transparent border-white text-white'
                : 'bg-transparent border-zinc-700 text-zinc-600'
              }`}>
                {done ? (
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                ) : num}
              </div>
              <span className="text-xs font-bold uppercase tracking-wider hidden sm:block">{label}</span>
            </div>
            {i < STEP_LABELS.length - 1 && (
              <div className={`w-8 h-0.5 mx-1 ${done ? 'bg-[#ff5a1f]' : 'bg-zinc-800'}`} />
            )}
          </div>
        )
      })}
    </div>
  )
}

// ── Step 1: Upload ────────────────────────────────────────────────────────────

function StepUpload({
  mode,
  onModeChange,
  onFile,
}: {
  mode: Mode
  onModeChange: (m: Mode) => void
  onFile: (text: string, name: string) => void
}) {
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  function handleFile(file: File) {
    const reader = new FileReader()
    reader.onload = ev => onFile(ev.target?.result as string, file.name)
    reader.readAsText(file)
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">What are you importing?</p>
        <div className="grid grid-cols-2 gap-3">
          {([
            ['drivers', 'Drivers', 'Bulk add drivers to your roster'],
            ['events_results', 'Events + Results', 'Import historical race results'],
          ] as [Mode, string, string][]).map(([id, label, hint]) => (
            <button
              key={id}
              onClick={() => onModeChange(id)}
              className={`text-left p-4 rounded-xl border-2 transition-all ${
                mode === id
                  ? 'border-[#ff5a1f] bg-[#ff5a1f]/10'
                  : 'border-zinc-700 bg-zinc-900/50 hover:border-zinc-500'
              }`}
            >
              <p className={`font-black text-sm ${mode === id ? 'text-[#ff5a1f]' : 'text-white'}`}>{label}</p>
              <p className="text-xs text-zinc-500 mt-1">{hint}</p>
            </button>
          ))}
        </div>
      </div>

      <div
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => {
          e.preventDefault(); setDragging(false)
          const file = e.dataTransfer.files[0]
          if (file) handleFile(file)
        }}
        onClick={() => inputRef.current?.click()}
        className={`flex flex-col items-center justify-center w-full h-40 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
          dragging ? 'border-[#ff5a1f] bg-[#ff5a1f]/5' : 'border-zinc-700 bg-zinc-900/30 hover:border-zinc-500'
        }`}
      >
        <svg className="w-10 h-10 text-zinc-600 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
        </svg>
        <p className="text-sm text-zinc-400 font-semibold">Drop CSV here or click to upload</p>
        <p className="text-xs text-zinc-600 mt-1">Any column order — you&apos;ll map them in the next step</p>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,.txt"
          className="hidden"
          onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
        />
      </div>
    </div>
  )
}

// ── Step 2: Map Columns ───────────────────────────────────────────────────────

function StepMapColumns({
  mode,
  headers,
  rows,
  filename,
  columnMap,
  onMapChange,
  eventName,
  eventDate,
  className,
  onEventMetaChange,
  onBack,
  onPreview,
  pending,
  error,
}: {
  mode: Mode
  headers: string[]
  rows: RawRow[]
  filename: string
  columnMap: ColumnMap
  onMapChange: (field: string, header: string) => void
  eventName: string
  eventDate: string
  className: string
  onEventMetaChange: (field: 'eventName' | 'eventDate' | 'className', val: string) => void
  onBack: () => void
  onPreview: () => void
  pending: boolean
  error: string | null
}) {
  const fields = mode === 'drivers' ? DRIVER_FIELDS : RESULTS_FIELDS
  const inputCls = 'w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-[#ff5a1f] appearance-none'
  const mappedHeaders = new Set(Object.values(columnMap).filter(Boolean))

  return (
    <div className="space-y-6">
      {/* File info */}
      <div className="flex items-center gap-3 p-3 bg-zinc-800/50 rounded-xl">
        <svg className="w-5 h-5 text-zinc-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
        </svg>
        <div>
          <p className="text-white text-sm font-semibold">{filename}</p>
          <p className="text-zinc-500 text-xs">{rows.length} rows · {headers.length} columns detected</p>
        </div>
      </div>

      <p className="text-sm text-zinc-400">
        Match your CSV columns to Turn4 fields. We&apos;ve auto-guessed — fix anything that looks off.
      </p>

      {/* Mode B: Event metadata */}
      {mode === 'events_results' && (
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-xl p-5 space-y-4">
          <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Event Info</p>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-zinc-400 mb-1.5">
                Event Name <span className="text-[#ff5a1f]">*</span>
              </label>
              <input
                value={eventName}
                onChange={e => onEventMetaChange('eventName', e.target.value)}
                placeholder="Opening Night 2024"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-400 mb-1.5">
                Event Date <span className="text-[#ff5a1f]">*</span>
              </label>
              <input
                type="date"
                value={eventDate}
                onChange={e => onEventMetaChange('eventDate', e.target.value)}
                className={inputCls}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-400 mb-1.5">Racing Class (optional)</label>
            <input
              value={className}
              onChange={e => onEventMetaChange('className', e.target.value)}
              placeholder="Handle Stock Predator"
              className={inputCls}
            />
          </div>
        </div>
      )}

      {/* Column mapping table */}
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-white/[0.06] flex items-center justify-between">
          <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Column Mapping</p>
          <p className="text-xs text-zinc-600">
            {Object.values(columnMap).filter(Boolean).length}/{fields.length} mapped
          </p>
        </div>
        <div className="divide-y divide-white/[0.04]">
          {fields.map(f => {
            const mapped = !!columnMap[f.key]
            return (
              <div key={f.key} className="flex items-center gap-4 px-5 py-3">
                <div className="w-44 flex-shrink-0">
                  <p className="text-sm font-semibold text-white">{f.label}</p>
                  {f.required && (
                    <p className="text-[10px] text-[#ff5a1f] uppercase font-bold tracking-wide">required</p>
                  )}
                </div>
                <div className="flex-1">
                  <select
                    value={columnMap[f.key] ?? ''}
                    onChange={e => onMapChange(f.key, e.target.value)}
                    className={`${inputCls} ${!mapped && f.required ? 'border-[#ff5a1f]/60' : ''}`}
                  >
                    <option value="">— not mapped —</option>
                    {headers.map(h => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>
                <div className="w-5 flex-shrink-0">
                  {mapped && (
                    <svg className="w-5 h-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Header chips — shows which are mapped vs unused */}
      <div className="bg-zinc-900/30 border border-white/[0.04] rounded-xl p-4">
        <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mb-2">
          CSV headers — orange = mapped
        </p>
        <div className="flex flex-wrap gap-1.5">
          {headers.map(h => (
            <span
              key={h}
              className={`px-2 py-1 rounded text-xs font-mono ${
                mappedHeaders.has(h)
                  ? 'bg-[#ff5a1f]/20 text-[#ff5a1f] border border-[#ff5a1f]/30'
                  : 'bg-zinc-800 text-zinc-500 border border-transparent'
              }`}
            >
              {h}
            </span>
          ))}
        </div>
      </div>

      {error && <p className="text-red-400 text-sm">{error}</p>}

      <div className="flex items-center justify-between">
        <button onClick={onBack} className="text-zinc-500 hover:text-white text-sm font-bold transition-colors">
          ← Back
        </button>
        <button
          onClick={onPreview}
          disabled={pending}
          className="bg-[#ff5a1f] hover:brightness-110 text-white font-black px-6 py-2.5 rounded-xl text-sm disabled:opacity-50 transition-all"
        >
          {pending ? 'Running preview…' : 'Preview Import →'}
        </button>
      </div>
    </div>
  )
}

// ── Step 3: Preview ───────────────────────────────────────────────────────────

function StepPreview({
  preview,
  onBack,
  onCommit,
  pending,
}: {
  preview: ImportPreview
  onBack: () => void
  onCommit: () => void
  pending: boolean
}) {
  const totalRows = preview.willCreate + preview.willMatch + preview.willError

  return (
    <div className="space-y-6">
      <p className="text-sm text-zinc-400">
        Nothing has been written yet. Review what will happen, then commit.
      </p>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-green-950/30 border border-green-900/40 rounded-xl p-4 text-center">
          <p className="text-3xl font-black text-green-400">{preview.willCreate}</p>
          <p className="text-[10px] text-green-600 uppercase font-bold tracking-widest mt-1">Will Create</p>
        </div>
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-xl p-4 text-center">
          <p className="text-3xl font-black text-zinc-400">{preview.willMatch}</p>
          <p className="text-[10px] text-zinc-600 uppercase font-bold tracking-widest mt-1">Already Exists</p>
        </div>
        <div className={`rounded-xl p-4 text-center border ${
          preview.willError > 0
            ? 'bg-red-950/30 border-red-900/40'
            : 'bg-zinc-900/30 border-white/[0.04]'
        }`}>
          <p className={`text-3xl font-black ${preview.willError > 0 ? 'text-red-400' : 'text-zinc-700'}`}>
            {preview.willError}
          </p>
          <p className={`text-[10px] uppercase font-bold tracking-widest mt-1 ${
            preview.willError > 0 ? 'text-red-600' : 'text-zinc-700'
          }`}>Errors</p>
        </div>
      </div>

      {/* Event info (Mode B) */}
      {preview.kind === 'events_results' && preview.eventName && (
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-xl px-5 py-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-[#ff5a1f]/20 flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-[#ff5a1f]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <div>
            <p className="text-white font-bold">{preview.eventName}</p>
            <p className="text-zinc-500 text-sm">
              {preview.eventDate}
              {preview.classNames?.length ? ` · ${preview.classNames.join(', ')}` : ''}
            </p>
          </div>
        </div>
      )}

      {/* Row preview list */}
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-white/[0.06] flex items-center justify-between">
          <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Row Preview</p>
          {preview.lines.length < totalRows && (
            <p className="text-xs text-zinc-600">showing first {preview.lines.length} of {totalRows}</p>
          )}
        </div>
        <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.03]">
          {preview.lines.map((line, i) => (
            <div key={i} className="flex items-center gap-3 px-5 py-2.5">
              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${
                line.status === 'create' ? 'bg-green-500'
                : line.status === 'match' ? 'bg-zinc-600'
                : 'bg-red-500'
              }`} />
              <span className={`text-xs font-mono leading-relaxed ${
                line.status === 'create' ? 'text-green-400'
                : line.status === 'match' ? 'text-zinc-500'
                : 'text-red-400'
              }`}>{line.text}</span>
            </div>
          ))}
        </div>
      </div>

      {preview.willError > 0 && (
        <p className="text-xs text-yellow-500">
          {preview.willError} row{preview.willError !== 1 ? 's' : ''} will be skipped due to errors.
          The remaining {preview.willCreate + preview.willMatch} will still be imported.
        </p>
      )}

      <div className="flex items-center justify-between">
        <button onClick={onBack} className="text-zinc-500 hover:text-white text-sm font-bold transition-colors">
          ← Back to mapping
        </button>
        <button
          onClick={onCommit}
          disabled={pending || (preview.willCreate === 0)}
          className="bg-[#ff5a1f] hover:brightness-110 text-white font-black px-6 py-2.5 rounded-xl text-sm disabled:opacity-50 transition-all"
        >
          {pending ? 'Importing…' : `Commit ${preview.willCreate} New Rows →`}
        </button>
      </div>
    </div>
  )
}

// ── Step 4: Done ──────────────────────────────────────────────────────────────

function StepDone({
  result,
  mode,
  onReset,
}: {
  result: CommitResult
  mode: Mode
  onReset: () => void
}) {
  const hasErrors = result.errors.length > 0

  return (
    <div className="space-y-6 text-center py-4">
      <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full mx-auto ${
        hasErrors ? 'bg-yellow-500/20' : 'bg-green-500/20'
      }`}>
        {hasErrors ? (
          <svg className="w-8 h-8 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          </svg>
        ) : (
          <svg className="w-8 h-8 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
      </div>

      <div>
        <p className={`text-2xl font-black ${hasErrors ? 'text-yellow-300' : 'text-white'}`}>
          {hasErrors ? 'Imported with warnings' : 'Import complete'}
        </p>
        <p className="text-zinc-400 text-sm mt-2">
          <span className="text-white font-bold">{result.created}</span> created
          {result.matched > 0 && (
            <> · <span className="text-zinc-300 font-bold">{result.matched}</span> already existed</>
          )}
          {hasErrors && (
            <> · <span className="text-red-400 font-bold">{result.errors.length}</span> error{result.errors.length !== 1 ? 's' : ''}</>
          )}
        </p>
      </div>

      {hasErrors && (
        <div className="text-left bg-red-950/20 border border-red-900/30 rounded-xl p-4 space-y-1">
          <p className="text-xs font-bold text-red-400 uppercase tracking-widest mb-2">Errors</p>
          {result.errors.slice(0, 10).map((e, i) => (
            <p key={i} className="text-xs text-red-300 font-mono">{e}</p>
          ))}
          {result.errors.length > 10 && (
            <p className="text-xs text-red-600">+{result.errors.length - 10} more</p>
          )}
        </div>
      )}

      <div className="flex gap-3 justify-center pt-2">
        <button
          onClick={onReset}
          className="bg-[#ff5a1f] hover:brightness-110 text-white font-black px-6 py-2.5 rounded-xl text-sm transition-all"
        >
          Import Another File
        </button>
        <a
          href={mode === 'drivers' ? '/drivers' : '/events'}
          className="border border-zinc-700 text-zinc-300 hover:text-white font-bold px-6 py-2.5 rounded-xl text-sm transition-colors inline-block"
        >
          View {mode === 'drivers' ? 'Drivers' : 'Events'} →
        </a>
      </div>
    </div>
  )
}

// ── Main export ───────────────────────────────────────────────────────────────

export function ImportClient() {
  const [mode, setMode] = useState<Mode>('drivers')
  const [step, setStep] = useState<Step>(1)
  const [headers, setHeaders] = useState<string[]>([])
  const [rows, setRows] = useState<RawRow[]>([])
  const [filename, setFilename] = useState('')
  const [columnMap, setColumnMap] = useState<ColumnMap>({})
  const [eventName, setEventName] = useState('')
  const [eventDate, setEventDate] = useState('')
  const [className, setClassName] = useState('')
  const [preview, setPreview] = useState<ImportPreview | null>(null)
  const [commitResult, setCommitResult] = useState<CommitResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function handleFile(text: string, name: string) {
    const parsed = parseCSV(text)
    if (parsed.headers.length === 0) {
      setError('Could not parse CSV — check the file format')
      return
    }
    setFilename(name)
    setHeaders(parsed.headers)
    setRows(parsed.rows)
    setError(null)
    const fields = mode === 'drivers' ? DRIVER_FIELDS : RESULTS_FIELDS
    startTransition(async () => {
      const lastMap = await getLastColumnMap(mode)
      setColumnMap(buildInitialMap(fields, parsed.headers, lastMap))
      setStep(2)
    })
  }

  function handleMapChange(field: string, header: string) {
    setColumnMap(prev => ({ ...prev, [field]: header }))
  }

  function handlePreview() {
    setError(null)
    const fields = mode === 'drivers' ? DRIVER_FIELDS : RESULTS_FIELDS
    const requiredMapped = fields.filter(f => f.required).every(f => columnMap[f.key])
    if (!requiredMapped) {
      setError('Map all required fields before previewing')
      return
    }
    if (mode === 'events_results') {
      if (!eventName.trim()) { setError('Event name is required'); return }
      if (!eventDate.trim()) { setError('Event date is required'); return }
    }
    startTransition(async () => {
      const res = mode === 'drivers'
        ? await previewDriverImport(rows, columnMap, filename)
        : await previewResultsImport(rows, columnMap, eventName, eventDate, className, filename)
      if (res.error) { setError(res.error); return }
      if (res.preview) { setPreview(res.preview); setStep(3) }
    })
  }

  function handleCommit() {
    if (!preview) return
    startTransition(async () => {
      const result = mode === 'drivers'
        ? await commitDriverImport(rows, columnMap, preview.jobId)
        : await commitResultsImport(rows, columnMap, eventName, eventDate, className, preview.jobId)
      setCommitResult(result)
      setStep(4)
    })
  }

  function handleReset() {
    setMode('drivers')
    setStep(1)
    setHeaders([])
    setRows([])
    setFilename('')
    setColumnMap({})
    setEventName('')
    setEventDate('')
    setClassName('')
    setPreview(null)
    setCommitResult(null)
    setError(null)
  }

  return (
    <div>
      <ProgressBar step={step} />

      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-6">
        {step === 1 && (
          <>
            <StepUpload
              mode={mode}
              onModeChange={m => { setMode(m); setError(null) }}
              onFile={handleFile}
            />
            {error && <p className="text-red-400 text-sm mt-4">{error}</p>}
            {pending && <p className="text-zinc-500 text-xs mt-4">Loading previous column map…</p>}
          </>
        )}

        {step === 2 && (
          <StepMapColumns
            mode={mode}
            headers={headers}
            rows={rows}
            filename={filename}
            columnMap={columnMap}
            onMapChange={handleMapChange}
            eventName={eventName}
            eventDate={eventDate}
            className={className}
            onEventMetaChange={(field, val) => {
              if (field === 'eventName') setEventName(val)
              else if (field === 'eventDate') setEventDate(val)
              else setClassName(val)
            }}
            onBack={() => setStep(1)}
            onPreview={handlePreview}
            pending={pending}
            error={error}
          />
        )}

        {step === 3 && preview && (
          <StepPreview
            preview={preview}
            onBack={() => setStep(2)}
            onCommit={handleCommit}
            pending={pending}
          />
        )}

        {step === 4 && commitResult && (
          <StepDone
            result={commitResult}
            mode={mode}
            onReset={handleReset}
          />
        )}
      </div>
    </div>
  )
}
