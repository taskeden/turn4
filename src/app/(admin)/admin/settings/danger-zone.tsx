'use client'

import { useState } from 'react'
import { purgeInactiveTenants } from '@/app/actions/admin'

export function DangerZone({ inactiveCount }: { inactiveCount: number }) {
  const [purging, setPurging] = useState(false)
  const [purgeResult, setPurgeResult] = useState<{ purged?: number; error?: string } | null>(null)
  const [confirmPurge, setConfirmPurge] = useState(false)

  async function handlePurge() {
    setPurging(true)
    const result = await purgeInactiveTenants()
    setPurgeResult(result)
    setPurging(false)
    setConfirmPurge(false)
  }

  return (
    <div className="bg-zinc-900 border border-red-900/30 rounded-xl overflow-hidden">
      <div className="px-6 py-5 border-b border-red-900/30">
        <h3 className="text-sm font-bold text-red-400">Danger Zone</h3>
        <p className="text-xs text-zinc-500 mt-1">Irreversible and destructive actions.</p>
      </div>
      <div className="p-6 space-y-4">

        {/* Purge inactive tenants */}
        <div className="flex items-start justify-between gap-4 py-3 border-b border-zinc-800/60">
          <div>
            <p className="text-sm font-semibold text-white">Deactivate inactive tracks</p>
            <p className="text-xs text-zinc-500 mt-0.5">
              Mark tracks with no events in 12+ months as inactive.
              {inactiveCount > 0 && (
                <span className="text-red-400 font-semibold ml-1">{inactiveCount} eligible.</span>
              )}
            </p>
            {purgeResult && (
              <p className={`text-xs mt-1 font-medium ${purgeResult.error ? 'text-red-400' : 'text-green-400'}`}>
                {purgeResult.error ?? `${purgeResult.purged} track${purgeResult.purged === 1 ? '' : 's'} deactivated.`}
              </p>
            )}
          </div>
          <div className="flex-shrink-0">
            {!confirmPurge ? (
              <button
                onClick={() => setConfirmPurge(true)}
                disabled={inactiveCount === 0}
                className="px-4 py-2 text-xs font-bold text-red-400 bg-red-400/10 border border-red-400/20 rounded-lg hover:bg-red-400/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Deactivate
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setConfirmPurge(false)}
                  className="px-3 py-2 text-xs font-bold text-zinc-400 bg-zinc-800 border border-zinc-700 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  onClick={handlePurge}
                  disabled={purging}
                  className="px-3 py-2 text-xs font-bold text-white bg-red-600 border border-red-500 rounded-lg hover:bg-red-500 transition-colors disabled:opacity-60"
                >
                  {purging ? 'Working…' : 'Confirm'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Export */}
        <div className="flex items-center justify-between py-3">
          <div>
            <p className="text-sm font-semibold text-white">Export full data dump</p>
            <p className="text-xs text-zinc-500 mt-0.5">Download a complete JSON export of all platform data</p>
          </div>
          <a
            href="/api/admin/export"
            download
            className="px-4 py-2 text-xs font-bold text-zinc-300 bg-zinc-800 border border-zinc-700 rounded-lg hover:bg-zinc-700 hover:text-white transition-colors"
          >
            Export JSON
          </a>
        </div>

      </div>
    </div>
  )
}
