'use client'

import { useTransition, useState } from 'react'
import { TECH_CHECKLIST, type TechCheckItemId } from '@/lib/constants/dirt-oval'

type CheckResult = 'pass' | 'fail' | null

interface TechState {
  [itemId: string]: CheckResult
}

interface Props {
  entryId: string
  driverName: string
  carNumber: string | null
  initialState?: TechState
  onSave: (entryId: string, state: TechState) => Promise<void>
}

export function TechChecklist({ entryId, driverName, carNumber, initialState = {}, onSave }: Props) {
  const [state, setState] = useState<TechState>(initialState)
  const [pending, startTransition] = useTransition()
  const [expanded, setExpanded] = useState(false)

  const passed = TECH_CHECKLIST.filter(i => state[i.id] === 'pass').length
  const failed = TECH_CHECKLIST.filter(i => state[i.id] === 'fail').length
  const total = TECH_CHECKLIST.length
  const allPassed = passed === total

  function toggle(id: TechCheckItemId, result: CheckResult) {
    setState(prev => ({ ...prev, [id]: prev[id] === result ? null : result }))
  }

  function save() {
    startTransition(() => onSave(entryId, state))
  }

  return (
    <div className={`border rounded-xl overflow-hidden transition-colors ${
      allPassed ? 'border-green-900/40' : failed > 0 ? 'border-red-900/40' : 'border-white/[0.06]'
    }`}>
      {/* Summary row */}
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center justify-between px-4 py-3 bg-zinc-900/60 hover:bg-zinc-900 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="text-zinc-400 font-mono text-xs">{carNumber ?? '—'}</span>
          <span className="text-sm font-semibold text-white">{driverName}</span>
        </div>
        <div className="flex items-center gap-3">
          {allPassed && (
            <span className="text-xs font-bold text-green-400 bg-green-900/30 border border-green-900/40 px-2 py-0.5 rounded">✓ Tech Pass</span>
          )}
          {failed > 0 && (
            <span className="text-xs font-bold text-red-400 bg-red-900/30 border border-red-900/40 px-2 py-0.5 rounded">⚠ {failed} Fail{failed !== 1 ? 's' : ''}</span>
          )}
          {!allPassed && failed === 0 && (
            <span className="text-xs text-zinc-600">{passed}/{total}</span>
          )}
          <svg className={`w-4 h-4 text-zinc-600 transition-transform ${expanded ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
          </svg>
        </div>
      </button>

      {/* Checklist */}
      {expanded && (
        <div className="bg-[#111111]/60">
          <div className="divide-y divide-white/[0.03]">
            {TECH_CHECKLIST.map(item => {
              const result = state[item.id] ?? null
              return (
                <div key={item.id} className="flex items-center justify-between px-4 py-2.5">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-zinc-300 font-medium">{item.label}</p>
                    <p className="text-[10px] text-zinc-600">{item.detail}</p>
                  </div>
                  <div className="flex gap-1.5 flex-shrink-0 ml-3">
                    <button
                      onClick={() => toggle(item.id as TechCheckItemId, 'pass')}
                      className={`w-16 py-1 rounded text-[11px] font-bold transition-all ${
                        result === 'pass'
                          ? 'bg-green-900/60 text-green-400 border border-green-900/40'
                          : 'bg-zinc-800/50 text-zinc-600 hover:bg-zinc-800 hover:text-zinc-400'
                      }`}
                    >
                      Pass
                    </button>
                    <button
                      onClick={() => toggle(item.id as TechCheckItemId, 'fail')}
                      className={`w-16 py-1 rounded text-[11px] font-bold transition-all ${
                        result === 'fail'
                          ? 'bg-red-900/60 text-red-400 border border-red-900/40'
                          : 'bg-zinc-800/50 text-zinc-600 hover:bg-zinc-800 hover:text-zinc-400'
                      }`}
                    >
                      Fail
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
          {/* Actions */}
          <div className="px-4 py-3 border-t border-white/[0.05] flex items-center justify-between">
            <div className="text-xs text-zinc-600">
              {failed > 0 ? (
                <span className="text-red-400 font-semibold">⚠ Kart cannot race until failures are resolved</span>
              ) : allPassed ? (
                <span className="text-green-400 font-semibold">All items checked — kart cleared</span>
              ) : (
                <span>{passed} of {total} items checked</span>
              )}
            </div>
            <button
              onClick={save}
              disabled={pending}
              className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#E8651A]/15 text-[#E8651A] hover:bg-[#E8651A]/25 disabled:opacity-40 transition-all"
            >
              {pending ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
