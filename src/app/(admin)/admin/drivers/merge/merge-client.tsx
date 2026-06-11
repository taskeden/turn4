'use client'

import { useState, useTransition } from 'react'
import { mergeDrivers } from '@/app/actions/admin-privileged'

type DriverRecord = {
  id: string
  first_name: string | null
  last_name: string | null
  city: string | null
  state: string | null
  is_claimed: boolean | null
  is_active: boolean
  career_starts: number | null
  career_wins: number | null
  carNumber: string | null
}

type SuspectedGroup = {
  name: string
  drivers: DriverRecord[]
}

function DriverCard({ driver, label, color }: { driver: DriverRecord; label: string; color: string }) {
  const name = [driver.first_name, driver.last_name].filter(Boolean).join(' ') || 'Unknown'
  return (
    <div className={`bg-zinc-900 border-2 rounded-xl p-5`} style={{ borderColor: color }}>
      <p className="text-[10px] font-black uppercase tracking-widest mb-3" style={{ color }}>{label}</p>
      <p className="text-xl font-black text-white">{name}</p>
      {driver.carNumber && (
        <p className="text-4xl font-black text-[#E8651A] mt-1">#{driver.carNumber}</p>
      )}
      <div className="mt-4 space-y-1.5 text-sm text-zinc-400">
        {[driver.city, driver.state].filter(Boolean).join(', ') && (
          <p>{[driver.city, driver.state].filter(Boolean).join(', ')}</p>
        )}
        <p className="tabular-nums">{driver.career_starts ?? 0} starts · {driver.career_wins ?? 0} wins</p>
        <p>{driver.is_claimed ? '✓ Claimed' : '○ Unclaimed'}</p>
        <p className="text-[10px] font-mono text-zinc-600">{driver.id}</p>
      </div>
    </div>
  )
}

export function MergeClient({
  primaryDriver,
  duplicateDriver,
  suspectedGroups,
}: {
  primaryDriver: DriverRecord | null
  duplicateDriver: DriverRecord | null
  suspectedGroups: SuspectedGroup[]
}) {
  const [mergeError, setMergeError] = useState<string | null>(null)
  const [mergeSuccess, setMergeSuccess] = useState(false)
  const [isPending, startTransition] = useTransition()

  const handleMerge = () => {
    if (!primaryDriver || !duplicateDriver) return
    setMergeError(null)
    startTransition(async () => {
      const result = await mergeDrivers(primaryDriver.id, duplicateDriver.id)
      if (result.error) setMergeError(result.error)
      else setMergeSuccess(true)
    })
  }

  return (
    <div className="space-y-8">
      {/* Merge comparison */}
      {primaryDriver && duplicateDriver ? (
        <div className="space-y-6">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider">Merge Preview</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <DriverCard driver={primaryDriver} label="Keep (Primary)" color="#22C55E" />
            <DriverCard driver={duplicateDriver} label="Remove (Duplicate)" color="#CC2222" />
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
            <p className="text-sm text-zinc-400 mb-3">
              This will move all results, karts, and history from the duplicate to the primary driver, then deactivate the duplicate.
              <span className="text-[#CC2222] font-bold"> This cannot be undone.</span>
            </p>
            {mergeError && (
              <p className="text-sm text-red-400 mb-3">{mergeError}</p>
            )}
            {mergeSuccess ? (
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold text-green-400">Merge complete!</span>
                <a href="/admin/drivers" className="text-sm text-[#E8651A] hover:underline">← Back to Drivers</a>
              </div>
            ) : (
              <button
                onClick={handleMerge}
                disabled={isPending}
                className="px-6 py-2.5 bg-[#CC2222] hover:brightness-110 text-white text-sm font-black rounded-lg transition-all disabled:opacity-50"
              >
                {isPending ? 'Merging…' : `Merge ${duplicateDriver.first_name ?? 'Duplicate'} → ${primaryDriver.first_name ?? 'Primary'}`}
              </button>
            )}
          </div>
        </div>
      ) : (primaryDriver || duplicateDriver) ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
          <p className="text-sm text-zinc-400">
            {primaryDriver ? 'Primary driver selected. ' : 'Duplicate driver selected. '}
            Select both a primary and duplicate driver from the suspected duplicates below to compare.
          </p>
          {primaryDriver && (
            <div className="mt-4">
              <DriverCard driver={primaryDriver} label="Primary Selected" color="#22C55E" />
            </div>
          )}
        </div>
      ) : null}

      {/* Suspected duplicates */}
      {suspectedGroups.length > 0 && (
        <div>
          <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
            Suspected Duplicates ({suspectedGroups.length} groups)
          </h2>
          <div className="space-y-4">
            {suspectedGroups.map((group) => (
              <div key={group.name} className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-950">
                  <p className="text-sm font-bold text-white">{group.name}</p>
                  <p className="text-xs text-zinc-500">{group.drivers.length} entries found</p>
                </div>
                <div className="divide-y divide-zinc-800/60">
                  {group.drivers.map(driver => (
                    <div key={driver.id} className="flex items-center justify-between px-4 py-3">
                      <div className="flex items-center gap-3">
                        {driver.carNumber && (
                          <span className="text-sm font-black text-[#E8651A] tabular-nums">#{driver.carNumber}</span>
                        )}
                        <div>
                          <p className="text-sm text-zinc-300">
                            {[driver.city, driver.state].filter(Boolean).join(', ') || 'Location unknown'}
                          </p>
                          <p className="text-xs text-zinc-600 font-mono">{driver.id.slice(0, 8)}…</p>
                        </div>
                        {driver.is_claimed && (
                          <span className="text-[10px] font-bold text-blue-400 bg-blue-400/10 border border-blue-400/20 px-1.5 py-0.5 rounded uppercase">claimed</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <a
                          href={`/admin/drivers/merge?primary=${driver.id}`}
                          className="text-xs font-bold text-green-400 hover:underline px-2 py-1 bg-green-400/10 border border-green-400/20 rounded"
                        >
                          Keep
                        </a>
                        <a
                          href={`/admin/drivers/merge?${primaryDriver ? `primary=${primaryDriver.id}&` : ''}duplicate=${driver.id}`}
                          className="text-xs font-bold text-red-400 hover:underline px-2 py-1 bg-red-400/10 border border-red-400/20 rounded"
                        >
                          Remove
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
                {group.drivers.length === 2 && (
                  <div className="px-4 py-3 border-t border-zinc-800 bg-zinc-950">
                    <a
                      href={`/admin/drivers/merge?primary=${group.drivers[0].id}&duplicate=${group.drivers[1].id}`}
                      className="text-xs font-bold text-[#E8651A] hover:underline"
                    >
                      Review Merge →
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {suspectedGroups.length === 0 && !primaryDriver && !duplicateDriver && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-12 text-center">
          <p className="text-zinc-500 text-sm font-medium">No suspected duplicates found</p>
          <p className="text-zinc-600 text-xs mt-1">All active drivers have unique names</p>
        </div>
      )}
    </div>
  )
}
