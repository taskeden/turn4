'use client'

import { useState, useTransition } from 'react'
import { importDrivers, type DriverRow } from '@/app/actions/import'

type ParsedRow = DriverRow & { _rowNum: number; _error?: string }

function parseCSV(text: string): ParsedRow[] {
  const lines = text.trim().split(/\r?\n/)
  if (lines.length < 2) return []

  const header = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/\s+/g, '_'))
  const rows: ParsedRow[] = []

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim().replace(/^"|"$/g, ''))
    const row: Record<string, string> = {}
    header.forEach((h, idx) => { row[h] = values[idx] ?? '' })

    rows.push({
      _rowNum: i + 1,
      first_name: row.first_name ?? row.firstname ?? row['first name'] ?? '',
      last_name: row.last_name ?? row.lastname ?? row['last name'] ?? '',
      car_number: row.car_number ?? row.carnumber ?? row.car ?? row.number ?? '',
      city: row.city ?? '',
      state: row.state ?? '',
      color: row.color ?? row.car_color ?? row.colour ?? '',
    })
  }

  return rows.filter(r => r.first_name || r.last_name)
}

export function ImportClient() {
  const [rows, setRows] = useState<ParsedRow[]>([])
  const [fileName, setFileName] = useState<string | null>(null)
  const [result, setResult] = useState<{ imported: number; skipped: number; errors: string[] } | null>(null)
  const [pending, startTransition] = useTransition()

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setFileName(file.name)
    setResult(null)
    const reader = new FileReader()
    reader.onload = ev => {
      const text = ev.target?.result as string
      setRows(parseCSV(text))
    }
    reader.readAsText(file)
  }

  function doImport() {
    const cleanRows = rows.map(({ _rowNum: _r, _error: _e, ...rest }) => rest)
    startTransition(async () => {
      const res = await importDrivers(cleanRows)
      setResult(res)
      if (res.imported > 0) setRows([])
    })
  }

  return (
    <div className="space-y-6">
      {/* Upload area */}
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-6">
        <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-4">Upload CSV</h2>

        <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-zinc-700 rounded-xl cursor-pointer hover:border-[#E8651A]/50 transition-colors bg-zinc-800/30">
          <svg className="w-8 h-8 text-zinc-600 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
          </svg>
          <span className="text-sm text-zinc-500">
            {fileName ? fileName : 'Click to upload CSV'}
          </span>
          <span className="text-xs text-zinc-700 mt-1">first_name, last_name, car_number, city, state, color</span>
          <input type="file" accept=".csv,.txt" className="hidden" onChange={handleFile} />
        </label>

        {rows.length > 0 && !result && (
          <div className="mt-4 flex items-center justify-between">
            <p className="text-sm text-zinc-400">{rows.length} driver{rows.length !== 1 ? 's' : ''} ready to import</p>
            <button
              onClick={doImport}
              disabled={pending}
              className="bg-[#E8651A] hover:brightness-110 text-white font-bold px-5 py-2.5 rounded-xl text-sm transition-all disabled:opacity-50"
            >
              {pending ? 'Importing…' : `Import ${rows.length} Drivers`}
            </button>
          </div>
        )}
      </div>

      {/* Result */}
      {result && (
        <div className={`rounded-2xl border p-5 ${result.errors.length > 0 ? 'bg-yellow-950/20 border-yellow-900/30' : 'bg-green-950/20 border-green-900/30'}`}>
          <p className={`font-bold text-base ${result.errors.length > 0 ? 'text-yellow-400' : 'text-green-400'}`}>
            {result.imported} driver{result.imported !== 1 ? 's' : ''} imported
            {result.skipped > 0 && `, ${result.skipped} skipped`}
          </p>
          {result.errors.length > 0 && (
            <ul className="mt-2 space-y-1">
              {result.errors.map((e, i) => (
                <li key={i} className="text-xs text-red-400">{e}</li>
              ))}
            </ul>
          )}
          <a href="/dashboard/drivers" className="inline-block mt-3 text-xs font-semibold text-[#E8651A] hover:underline">
            View drivers →
          </a>
        </div>
      )}

      {/* Preview table */}
      {rows.length > 0 && !result && (
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
          <div className="px-6 py-3 border-b border-white/[0.06]">
            <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Preview</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  <th className="text-left px-6 py-3 text-[10px] font-bold text-zinc-600 uppercase tracking-wider">#</th>
                  <th className="text-left px-6 py-3 text-[10px] font-bold text-zinc-600 uppercase tracking-wider">Name</th>
                  <th className="text-left px-4 py-3 text-[10px] font-bold text-zinc-600 uppercase tracking-wider">Car</th>
                  <th className="text-left px-4 py-3 text-[10px] font-bold text-zinc-600 uppercase tracking-wider">Hometown</th>
                  <th className="text-left px-4 py-3 text-[10px] font-bold text-zinc-600 uppercase tracking-wider">Color</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.03]">
                {rows.slice(0, 20).map((row) => (
                  <tr key={row._rowNum}>
                    <td className="px-6 py-3 text-zinc-600 text-xs">{row._rowNum}</td>
                    <td className="px-6 py-3 text-white font-semibold">
                      {row.first_name} {row.last_name}
                    </td>
                    <td className="px-4 py-3 text-zinc-400 font-bold">{row.car_number || '—'}</td>
                    <td className="px-4 py-3 text-zinc-500">
                      {[row.city, row.state].filter(Boolean).join(', ') || '—'}
                    </td>
                    <td className="px-4 py-3">
                      {row.color ? (
                        <span className="inline-flex items-center gap-2">
                          <span className="w-4 h-4 rounded" style={{ background: row.color }} />
                          <span className="text-zinc-500 text-xs">{row.color}</span>
                        </span>
                      ) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length > 20 && (
              <p className="px-6 py-3 text-xs text-zinc-600">+{rows.length - 20} more rows</p>
            )}
          </div>
        </div>
      )}

      {/* Template download hint */}
      <div className="bg-zinc-900/30 border border-white/[0.04] rounded-xl p-5">
        <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">CSV Format</h3>
        <p className="text-xs text-zinc-600 mb-3">Column headers (first row) — extra columns are ignored:</p>
        <code className="block text-xs text-zinc-400 bg-black/40 rounded-lg px-4 py-3 font-mono">
          first_name,last_name,car_number,city,state,color<br />
          John,Smith,7,Westville,IN,#E8651A<br />
          Jane,Doe,22,Crown Point,IN,#3B82F6
        </code>
      </div>
    </div>
  )
}
