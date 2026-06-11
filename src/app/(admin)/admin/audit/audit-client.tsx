'use client'

import { useState } from 'react'
import type { AuditRow } from './page'

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
    </svg>
  )
}

function AuditEntry({ log }: { log: AuditRow }) {
  const [expanded, setExpanded] = useState(false)
  const hasDetail = log.before || log.after
  const date = new Date(log.created_at)
  const dateStr = date.toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  })

  return (
    <div className="border-b border-zinc-800/60 last:border-0">
      <div
        className={`flex items-center gap-4 px-6 py-3.5 hover:bg-zinc-800/20 transition-colors ${hasDetail ? 'cursor-pointer' : ''}`}
        onClick={() => hasDetail && setExpanded(prev => !prev)}
      >
        {/* Time */}
        <span className="text-xs text-zinc-600 w-40 flex-shrink-0 font-mono">{dateStr}</span>

        {/* Actor */}
        <span className="text-xs text-zinc-500 w-44 flex-shrink-0 truncate">
          {log.actorEmail ?? log.actor_user_id.slice(0, 8) + '…'}
        </span>

        {/* Action */}
        <span className="text-xs font-bold text-[#E8651A] font-mono flex-shrink-0">{log.action}</span>

        {/* Target */}
        <span className="text-xs text-zinc-500 flex-1 truncate">
          {log.target_type && log.target_id ? (
            <span>{log.target_type} · <span className="font-mono">{log.target_id.slice(0, 8)}…</span></span>
          ) : '—'}
        </span>

        {/* Note */}
        <span className="text-xs text-zinc-600 flex-1 truncate hidden lg:block">{log.note ?? '—'}</span>

        {/* Expand toggle */}
        {hasDetail && (
          <span className="text-zinc-600 flex-shrink-0">
            <ChevronIcon open={expanded} />
          </span>
        )}
      </div>

      {expanded && (log.before || log.after) && (
        <div className="px-6 pb-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {log.before && (
            <div>
              <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider mb-1">Before</p>
              <pre className="text-xs text-zinc-400 bg-zinc-950 border border-zinc-800 rounded-lg p-3 overflow-auto max-h-40 whitespace-pre-wrap break-all">
                {JSON.stringify(log.before, null, 2)}
              </pre>
            </div>
          )}
          {log.after && (
            <div>
              <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider mb-1">After</p>
              <pre className="text-xs text-zinc-400 bg-zinc-950 border border-zinc-800 rounded-lg p-3 overflow-auto max-h-40 whitespace-pre-wrap break-all">
                {JSON.stringify(log.after, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function AuditClient({ logs }: { logs: AuditRow[] }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
      {/* Column headers */}
      <div className="flex items-center gap-4 px-6 py-3 border-b border-zinc-800 bg-zinc-950">
        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider w-40 flex-shrink-0">Time</span>
        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider w-44 flex-shrink-0">Actor</span>
        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider flex-shrink-0">Action</span>
        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider flex-1">Target</span>
        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider flex-1 hidden lg:block">Note</span>
        <span className="w-4 flex-shrink-0" />
      </div>

      {logs.map(log => (
        <AuditEntry key={log.id} log={log} />
      ))}
    </div>
  )
}
