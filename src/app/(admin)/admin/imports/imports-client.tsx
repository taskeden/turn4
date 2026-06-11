'use client'

import type { ImportJobRow } from './page'

const STATUS_STYLES: Record<string, string> = {
  committed: 'text-green-400 bg-green-400/10 border-green-400/20',
  failed: 'text-red-400 bg-red-400/10 border-red-400/20',
  previewed: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
  pending: 'text-zinc-400 bg-zinc-800 border-zinc-700',
  processing: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
}

function StatusBadge({ status }: { status: string }) {
  const style = STATUS_STYLES[status] ?? 'text-zinc-400 bg-zinc-800 border-zinc-700'
  return (
    <span className={`inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${style}`}>
      {status}
    </span>
  )
}

export function ImportsClient({ jobs }: { jobs: ImportJobRow[] }) {
  if (jobs.length === 0) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-12 text-center">
        <p className="text-zinc-500 text-sm">No import jobs found</p>
      </div>
    )
  }

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
      <table className="w-full">
        <thead>
          <tr className="border-b border-zinc-800">
            <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Track</th>
            <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">File</th>
            <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Kind</th>
            <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Status</th>
            <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Summary</th>
            <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Date</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-800/60">
          {jobs.map((job) => {
            const date = new Date(job.created_at).toLocaleDateString('en-US', {
              month: 'short', day: 'numeric', year: 'numeric',
            })
            const summary = job.summary
            const willCreate = (summary?.willCreate as number) ?? null
            const willMatch = (summary?.willMatch as number) ?? null
            const errors = (summary?.errors as number) ?? null

            return (
              <tr key={job.id} className="hover:bg-zinc-800/20 transition-colors">
                <td className="px-6 py-4">
                  <p className="text-sm font-semibold text-white">{job.trackName ?? '—'}</p>
                </td>
                <td className="px-4 py-4">
                  <p className="text-sm text-zinc-300 max-w-[160px] truncate" title={job.filename ?? undefined}>
                    {job.filename ?? '—'}
                  </p>
                </td>
                <td className="px-4 py-4">
                  <span className="text-xs font-bold text-zinc-400 uppercase tracking-wide">
                    {job.kind}
                  </span>
                </td>
                <td className="px-4 py-4">
                  <StatusBadge status={job.status} />
                </td>
                <td className="px-4 py-4">
                  {summary ? (
                    <div className="flex flex-wrap gap-2 text-xs">
                      {willCreate != null && (
                        <span className="text-green-400 font-bold">{willCreate} create</span>
                      )}
                      {willMatch != null && (
                        <span className="text-blue-400 font-bold">{willMatch} match</span>
                      )}
                      {errors != null && errors > 0 && (
                        <span className="text-red-400 font-bold">{errors} err</span>
                      )}
                    </div>
                  ) : (
                    <span className="text-zinc-600 text-sm">—</span>
                  )}
                </td>
                <td className="px-6 py-4 text-right">
                  <span className="text-sm text-zinc-500">{date}</span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
