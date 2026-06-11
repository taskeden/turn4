'use client'

import { useState, useTransition } from 'react'
import { approveProfileClaim, rejectProfileClaim } from '@/app/actions/admin-privileged'
import type { ClaimRow } from './page'

const STATUS_STYLES: Record<string, string> = {
  pending: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
  approved: 'text-green-400 bg-green-400/10 border-green-400/20',
  rejected: 'text-red-400 bg-red-400/10 border-red-400/20',
}

function StatusBadge({ status }: { status: string }) {
  const style = STATUS_STYLES[status] ?? 'text-zinc-400 bg-zinc-800 border-zinc-700'
  return (
    <span className={`inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${style}`}>
      {status}
    </span>
  )
}

function ClaimRow({ claim }: { claim: ClaimRow }) {
  const [isPending, startTransition] = useTransition()
  const [localStatus, setLocalStatus] = useState(claim.status)
  const [error, setError] = useState<string | null>(null)

  const handleApprove = () => {
    setError(null)
    startTransition(async () => {
      const result = await approveProfileClaim(claim.id)
      if (result.error) setError(result.error)
      else setLocalStatus('approved')
    })
  }

  const handleReject = () => {
    setError(null)
    startTransition(async () => {
      const result = await rejectProfileClaim(claim.id)
      if (result.error) setError(result.error)
      else setLocalStatus('rejected')
    })
  }

  const date = new Date(claim.created_at)
  const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

  return (
    <tr className="border-b border-zinc-800/60 hover:bg-zinc-800/20 transition-colors">
      <td className="px-6 py-4">
        <p className="text-sm font-semibold text-white">{claim.driverName}</p>
        <p className="text-xs text-zinc-600 mt-0.5 font-mono">{claim.driver_id.slice(0, 8)}…</p>
      </td>
      <td className="px-4 py-4">
        <p className="text-sm text-zinc-300">{claim.claimantName || '—'}</p>
        <p className="text-xs text-zinc-500 mt-0.5">{claim.claimantEmail ?? '—'}</p>
      </td>
      <td className="px-4 py-4">
        <StatusBadge status={localStatus} />
      </td>
      <td className="px-4 py-4">
        <p className="text-sm text-zinc-500">{dateStr}</p>
      </td>
      <td className="px-6 py-4 text-right">
        {error && (
          <p className="text-xs text-red-400 mb-2">{error}</p>
        )}
        {localStatus === 'pending' ? (
          <div className="flex items-center gap-2 justify-end">
            <button
              onClick={handleApprove}
              disabled={isPending}
              className="px-3 py-1.5 bg-green-500/10 border border-green-500/30 text-green-400 text-xs font-bold rounded hover:bg-green-500/20 transition-colors disabled:opacity-50"
            >
              Approve
            </button>
            <button
              onClick={handleReject}
              disabled={isPending}
              className="px-3 py-1.5 bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-bold rounded hover:bg-red-500/20 transition-colors disabled:opacity-50"
            >
              Reject
            </button>
          </div>
        ) : (
          <span className="text-xs text-zinc-600">
            {claim.decided_at
              ? new Date(claim.decided_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
              : 'Decided'}
          </span>
        )}
      </td>
    </tr>
  )
}

export function ClaimsClient({ claims }: { claims: ClaimRow[] }) {
  const pending = claims.filter(c => c.status === 'pending')
  const decided = claims.filter(c => c.status !== 'pending')

  return (
    <div className="space-y-6">
      {pending.length > 0 && (
        <div>
          <h2 className="text-xs font-bold text-[#E8651A] uppercase tracking-widest mb-3">
            Pending ({pending.length})
          </h2>
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-800">
                  <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Driver</th>
                  <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Claimant</th>
                  <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Status</th>
                  <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Submitted</th>
                  <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pending.map(claim => <ClaimRow key={claim.id} claim={claim} />)}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {decided.length > 0 && (
        <div>
          <h2 className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-3">
            Decided ({decided.length})
          </h2>
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-800">
                  <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Driver</th>
                  <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Claimant</th>
                  <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Status</th>
                  <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Submitted</th>
                  <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {decided.map(claim => <ClaimRow key={claim.id} claim={claim} />)}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
