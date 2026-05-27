'use client'

import { useState, useTransition } from 'react'
import { importDrivers, importStandings, type DriverRow, type StandingsRow } from '@/app/actions/import'

type ImportTab = 'drivers' | 'standings'

// ── CSV parsers ──────────────────────────────────────────────────────────────

type ParsedDriver = DriverRow & { _rowNum: number }
type ParsedStandings = StandingsRow & { _rowNum: number }

function parseDriverCSV(text: string): ParsedDriver[] {
  const lines = text.trim().split(/\r?\n/)
  if (lines.length < 2) return []
  const header = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/\s+/g, '_'))
  return lines.slice(1).map((line, i) => {
    const vals = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''))
    const row: Record<string, string> = {}
    header.forEach((h, idx) => { row[h] = vals[idx] ?? '' })
    return {
      _rowNum: i + 2,
      first_name: row.first_name ?? row.firstname ?? row['first name'] ?? '',
      last_name: row.last_name ?? row.lastname ?? row['last name'] ?? '',
      car_number: row.car_number ?? row.carnumber ?? row.car ?? row.number ?? '',
      city: row.city ?? '',
      state: row.state ?? '',
      color: row.color ?? row.car_color ?? row.colour ?? '',
    }
  }).filter(r => r.first_name || r.last_name)
}

function parseStandingsCSV(text: string): ParsedStandings[] {
  const lines = text.trim().split(/\r?\n/)
  if (lines.length < 2) return []
  const header = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/[\s#]/g, '_'))
  return lines.slice(1).map((line, i) => {
    const vals = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''))
    const row: Record<string, string> = {}
    header.forEach((h, idx) => { row[h] = vals[idx] ?? '' })
    return {
      _rowNum: i + 2,
      first_name: row.first_name ?? row.firstname ?? row['first_name'] ?? '',
      last_name: row.last_name ?? row.lastname ?? '',
      car_number: row.car_number ?? row.car ?? row.number ?? '',
      position: row.position ?? row.pos ?? row.rank ?? '',
      points_total: row.points_total ?? row.points ?? row.pts ?? '',
      wins: row.wins ?? row.win ?? '0',
      starts: row.starts ?? row.races ?? row.events ?? '0',
    }
  }).filter(r => r.first_name || r.last_name)
}

// ── Shared sub-components ────────────────────────────────────────────────────

function UploadArea({ label, hint, onFile }: { label: string; hint: string; onFile: (text: string, name: string) => void }) {
  const [fileName, setFileName] = useState<string | null>(null)
  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = ev => onFile(ev.target?.result as string, file.name)
    reader.readAsText(file)
  }
  return (
    <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-zinc-700 rounded-xl cursor-pointer hover:border-[#E8651A]/50 transition-colors bg-zinc-800/30">
      <svg className="w-8 h-8 text-zinc-600 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
      </svg>
      <span className="text-sm text-zinc-500">{fileName ?? label}</span>
      <span className="text-xs text-zinc-700 mt-1">{hint}</span>
      <input type="file" accept=".csv,.txt" className="hidden" onChange={handleChange} />
    </label>
  )
}

function ResultBanner({ result }: { result: { imported: number; skipped: number; errors: string[] } }) {
  return (
    <div className={`rounded-2xl border p-5 ${result.errors.length > 0 ? 'bg-yellow-950/20 border-yellow-900/30' : 'bg-green-950/20 border-green-900/30'}`}>
      <p className={`font-bold text-base ${result.errors.length > 0 ? 'text-yellow-400' : 'text-green-400'}`}>
        {result.imported} row{result.imported !== 1 ? 's' : ''} imported
        {result.skipped > 0 && `, ${result.skipped} skipped`}
      </p>
      {result.errors.map((e, i) => (
        <p key={i} className="text-xs text-red-400 mt-1">{e}</p>
      ))}
    </div>
  )
}

// ── Drivers tab ──────────────────────────────────────────────────────────────

function DriversTab() {
  const [rows, setRows] = useState<ParsedDriver[]>([])
  const [result, setResult] = useState<{ imported: number; skipped: number; errors: string[] } | null>(null)
  const [pending, startTransition] = useTransition()

  function doImport() {
    const clean = rows.map(({ _rowNum: _, ...rest }) => rest)
    startTransition(async () => {
      const res = await importDrivers(clean)
      setResult(res)
      if (res.imported > 0) setRows([])
    })
  }

  return (
    <div className="space-y-5">
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-6">
        <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-4">Upload CSV</h2>
        <UploadArea
          label="Click to upload CSV"
          hint="first_name, last_name, car_number, city, state, color"
          onFile={(text) => { setResult(null); setRows(parseDriverCSV(text)) }}
        />
        {rows.length > 0 && !result && (
          <div className="mt-4 flex items-center justify-between">
            <p className="text-sm text-zinc-400">{rows.length} driver{rows.length !== 1 ? 's' : ''} ready to import</p>
            <button onClick={doImport} disabled={pending} className="bg-[#E8651A] hover:brightness-110 text-white font-bold px-5 py-2.5 rounded-xl text-sm transition-all disabled:opacity-50">
              {pending ? 'Importing…' : `Import ${rows.length} Drivers`}
            </button>
          </div>
        )}
      </div>

      {result && <ResultBanner result={result} />}

      {rows.length > 0 && !result && (
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
          <div className="px-6 py-3 border-b border-white/[0.06]">
            <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Preview</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  {['#', 'Name', 'Car', 'Hometown', 'Color'].map(h => (
                    <th key={h} className="text-left px-6 py-3 text-[10px] font-bold text-zinc-600 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.03]">
                {rows.slice(0, 20).map(row => (
                  <tr key={row._rowNum}>
                    <td className="px-6 py-3 text-zinc-600 text-xs">{row._rowNum}</td>
                    <td className="px-6 py-3 text-white font-semibold">{row.first_name} {row.last_name}</td>
                    <td className="px-4 py-3 text-zinc-400 font-bold">{row.car_number || '—'}</td>
                    <td className="px-4 py-3 text-zinc-500">{[row.city, row.state].filter(Boolean).join(', ') || '—'}</td>
                    <td className="px-4 py-3">
                      {row.color ? <span className="inline-flex items-center gap-2"><span className="w-4 h-4 rounded" style={{ background: row.color }} /><span className="text-zinc-500 text-xs">{row.color}</span></span> : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length > 20 && <p className="px-6 py-3 text-xs text-zinc-600">+{rows.length - 20} more rows</p>}
          </div>
        </div>
      )}

      <div className="bg-zinc-900/30 border border-white/[0.04] rounded-xl p-5">
        <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">CSV Format</h3>
        <code className="block text-xs text-zinc-400 bg-black/40 rounded-lg px-4 py-3 font-mono">
          first_name,last_name,car_number,city,state,color<br />
          John,Smith,7,Westville,IN,#E8651A
        </code>
      </div>
    </div>
  )
}

// ── Standings tab ────────────────────────────────────────────────────────────

function StandingsTab({ programs }: { programs: { id: string; label: string }[] }) {
  const [rows, setRows] = useState<ParsedStandings[]>([])
  const [programId, setProgramId] = useState(programs[0]?.id ?? '')
  const [result, setResult] = useState<{ imported: number; skipped: number; errors: string[] } | null>(null)
  const [pending, startTransition] = useTransition()

  function doImport() {
    if (!programId) return
    const clean = rows.map(({ _rowNum: _, ...rest }) => rest)
    startTransition(async () => {
      const res = await importStandings(clean, programId)
      setResult(res)
      if (res.imported > 0) setRows([])
    })
  }

  if (programs.length === 0) {
    return (
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-8 text-center">
        <p className="text-zinc-500 text-sm">No active championship season found.</p>
        <a href="/points" className="text-xs text-[#E8651A] hover:underline mt-2 inline-block">Set up a season first →</a>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-6 space-y-4">
        <div>
          <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-1.5">Import into</label>
          <select
            value={programId}
            onChange={e => setProgramId(e.target.value)}
            className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-[#E8651A]"
          >
            {programs.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
        </div>
        <UploadArea
          label="Click to upload standings CSV"
          hint="position, first_name, last_name, car_number, points_total, wins, starts"
          onFile={(text) => { setResult(null); setRows(parseStandingsCSV(text)) }}
        />
        {rows.length > 0 && !result && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-zinc-400">{rows.length} driver{rows.length !== 1 ? 's' : ''} ready to import</p>
            <button onClick={doImport} disabled={pending || !programId} className="bg-[#E8651A] hover:brightness-110 text-white font-bold px-5 py-2.5 rounded-xl text-sm disabled:opacity-50">
              {pending ? 'Importing…' : `Import ${rows.length} Standings`}
            </button>
          </div>
        )}
      </div>

      {result && <ResultBanner result={result} />}

      {rows.length > 0 && !result && (
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
          <div className="px-6 py-3 border-b border-white/[0.06]">
            <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Preview</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  {['Pos', 'Name', 'Car', 'Points', 'W', 'Starts'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-[10px] font-bold text-zinc-600 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.03]">
                {rows.slice(0, 20).map(row => (
                  <tr key={row._rowNum}>
                    <td className="px-4 py-3 text-zinc-400 font-bold">{row.position || '—'}</td>
                    <td className="px-4 py-3 text-white font-semibold">{row.first_name} {row.last_name}</td>
                    <td className="px-4 py-3 text-zinc-400">#{row.car_number || '?'}</td>
                    <td className="px-4 py-3 text-[#E8651A] font-bold">{row.points_total || '0'}</td>
                    <td className="px-4 py-3 text-zinc-500">{row.wins || '0'}</td>
                    <td className="px-4 py-3 text-zinc-500">{row.starts || '0'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="bg-zinc-900/30 border border-white/[0.04] rounded-xl p-5">
        <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">CSV Format</h3>
        <code className="block text-xs text-zinc-400 bg-black/40 rounded-lg px-4 py-3 font-mono">
          position,first_name,last_name,car_number,points_total,wins,starts<br />
          1,Jake,Smith,7,340,3,8<br />
          2,Lisa,Johnson,22,315,1,8
        </code>
        <p className="text-xs text-zinc-600 mt-2">Existing standings rows will be overwritten. New drivers are created automatically.</p>
      </div>
    </div>
  )
}

// ── Main export ──────────────────────────────────────────────────────────────

export function ImportClient({ programs }: { programs: { id: string; label: string }[] }) {
  const [tab, setTab] = useState<ImportTab>('drivers')

  return (
    <div className="space-y-5">
      <div className="flex border-b border-zinc-800">
        {([['drivers', 'Drivers'], ['standings', 'Points Standings']] as [ImportTab, string][]).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-5 py-3 text-sm font-bold transition-colors ${tab === id ? 'text-white border-b-2 border-[#E8651A]' : 'text-zinc-500 hover:text-zinc-300'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'drivers' && <DriversTab />}
      {tab === 'standings' && <StandingsTab programs={programs} />}
    </div>
  )
}
