'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface DriverOption {
  id: string
  name: string
  location: string | null
  carNumber: string
  carColor: string
}

interface Props {
  drivers: DriverOption[]
  selectedA: string | null
  selectedB: string | null
}

function DriverPicker({
  label,
  drivers,
  value,
  excluded,
  onChange,
}: {
  label: string
  drivers: DriverOption[]
  value: string | null
  excluded: string | null
  onChange: (id: string) => void
}) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const selected = drivers.find(d => d.id === value)
  const filtered = query.trim()
    ? drivers.filter(d => d.id !== excluded && d.name.toLowerCase().includes(query.toLowerCase()))
    : []

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  return (
    <div ref={ref} className="flex-1 min-w-0">
      <p className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mb-2">{label}</p>
      {selected ? (
        <div className="flex items-center gap-3 bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2.5">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black border flex-shrink-0"
            style={{ color: selected.carColor, borderColor: selected.carColor, background: `${selected.carColor}15` }}
          >
            {selected.carNumber}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-white truncate">{selected.name}</p>
          </div>
          <button
            onClick={() => { onChange(''); setQuery(''); setOpen(false) }}
            className="text-zinc-600 hover:text-zinc-300 flex-shrink-0"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      ) : (
        <div className="relative">
          <input
            type="text"
            value={query}
            placeholder="Search driver…"
            onChange={e => { setQuery(e.target.value); setOpen(true) }}
            onFocus={() => setOpen(true)}
            className="w-full bg-zinc-900 border border-zinc-700 focus:border-[#E8651A]/50 rounded-xl px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none transition-colors"
          />
          {open && filtered.length > 0 && (
            <div className="absolute z-50 w-full mt-1 bg-zinc-900 border border-zinc-700 rounded-xl shadow-xl max-h-52 overflow-y-auto">
              {filtered.slice(0, 10).map(d => (
                <button
                  key={d.id}
                  onMouseDown={e => { e.preventDefault(); onChange(d.id); setQuery(''); setOpen(false) }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-zinc-800 transition-colors text-left"
                >
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-black border flex-shrink-0"
                    style={{ color: d.carColor, borderColor: d.carColor, background: `${d.carColor}15` }}
                  >
                    {d.carNumber}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{d.name}</p>
                    {d.location && <p className="text-[11px] text-zinc-600">{d.location}</p>}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function CompareSearch({ drivers, selectedA, selectedB }: Props) {
  const router = useRouter()
  const [a, setA] = useState(selectedA ?? '')
  const [b, setB] = useState(selectedB ?? '')

  function handleCompare() {
    if (a && b && a !== b) {
      router.push(`/drivers/compare?a=${a}&b=${b}`)
    }
  }

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
      <p className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-4">
        {selectedA && selectedB ? 'Change Drivers' : 'Pick Two Drivers'}
      </p>
      <div className="flex items-end gap-3">
        <DriverPicker label="Driver 1" drivers={drivers} value={a} excluded={b} onChange={setA} />
        <div className="pb-2.5 text-zinc-700 font-black text-sm flex-shrink-0">VS</div>
        <DriverPicker label="Driver 2" drivers={drivers} value={b} excluded={a} onChange={setB} />
      </div>
      <button
        onClick={handleCompare}
        disabled={!a || !b || a === b}
        className="mt-4 w-full bg-[#E8651A] hover:brightness-110 text-white font-black py-3 rounded-xl text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed"
      >
        Compare
      </button>
    </div>
  )
}
