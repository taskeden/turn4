'use client'

import { useState, useTransition } from 'react'
import { updateDriverField } from '@/app/actions/admin-privileged'
import type { DriverDetail, CarRow, ResultRow, TrackHistoryRow, ClaimRow } from './page'

// ─── Field Editor ─────────────────────────────────────────────────────────────

function EditableField({
  label,
  field,
  driverId,
  value,
  type = 'text',
}: {
  label: string
  field: string
  driverId: string
  value: string | null
  type?: string
}) {
  const [editing, setEditing] = useState(false)
  const [localValue, setLocalValue] = useState(value ?? '')
  const [saved, setSaved] = useState(value ?? '')
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const handleSave = () => {
    setError(null)
    startTransition(async () => {
      const result = await updateDriverField(driverId, field, localValue)
      if (result.error) {
        setError(result.error)
      } else {
        setSaved(localValue)
        setEditing(false)
      }
    })
  }

  return (
    <div className="flex items-start justify-between px-6 py-3 gap-4 border-b border-zinc-800/60 last:border-0">
      <span className="text-xs font-bold text-zinc-600 uppercase tracking-wider flex-shrink-0 w-28">{label}</span>
      <div className="flex-1">
        {editing ? (
          <div className="flex items-center gap-2">
            <input
              type={type}
              value={localValue}
              onChange={e => setLocalValue(e.target.value)}
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-sm text-white focus:outline-none focus:border-[#E8651A] transition-colors"
              autoFocus
            />
            <button
              onClick={handleSave}
              disabled={isPending}
              className="px-3 py-1 bg-[#E8651A] text-black text-xs font-bold rounded hover:brightness-110 transition-all disabled:opacity-50"
            >
              Save
            </button>
            <button
              onClick={() => { setEditing(false); setLocalValue(saved) }}
              className="px-3 py-1 bg-zinc-800 text-zinc-400 text-xs font-bold rounded hover:bg-zinc-700 transition-colors"
            >
              Cancel
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-sm text-zinc-300 flex-1">{saved || <span className="text-zinc-600">—</span>}</span>
            <button
              onClick={() => setEditing(true)}
              className="text-xs text-zinc-600 hover:text-zinc-400 transition-colors"
            >
              Edit
            </button>
          </div>
        )}
        {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
      </div>
    </div>
  )
}

// ─── Claimed toggle ────────────────────────────────────────────────────────────

function ClaimedToggle({ driverId, isClaimed }: { driverId: string; isClaimed: boolean }) {
  const [value, setValue] = useState(isClaimed)
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const toggle = () => {
    setError(null)
    startTransition(async () => {
      const result = await updateDriverField(driverId, 'is_claimed', String(!value))
      if (result.error) setError(result.error)
      else setValue(prev => !prev)
    })
  }

  return (
    <div className="flex items-start justify-between px-6 py-3 gap-4 border-b border-zinc-800/60">
      <span className="text-xs font-bold text-zinc-600 uppercase tracking-wider flex-shrink-0 w-28">Is Claimed</span>
      <div className="flex items-center gap-3 flex-1">
        <button
          onClick={toggle}
          disabled={isPending}
          className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors disabled:opacity-50 ${value ? 'bg-[#E8651A]' : 'bg-zinc-700'}`}
        >
          <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${value ? 'translate-x-4.5' : 'translate-x-0.5'}`} style={{ transform: value ? 'translateX(1.1rem)' : 'translateX(0.1rem)' }} />
        </button>
        <span className="text-sm text-zinc-300">{value ? 'Claimed' : 'Unclaimed'}</span>
        {error && <span className="text-xs text-red-400">{error}</span>}
      </div>
    </div>
  )
}

// ─── Main component ────────────────────────────────────────────────────────────

export function DriverDetailClient({
  driver,
  karts,
  results,
  trackHistory,
  claims,
}: {
  driver: DriverDetail
  karts: CarRow[]
  results: ResultRow[]
  trackHistory: TrackHistoryRow[]
  claims: ClaimRow[]
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* Left: Editable fields */}
      <div className="space-y-6">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-800">
            <h2 className="text-sm font-bold text-white">Edit Driver Info</h2>
          </div>
          <EditableField label="First Name" field="first_name" driverId={driver.id} value={driver.first_name} />
          <EditableField label="Last Name" field="last_name" driverId={driver.id} value={driver.last_name} />
          <EditableField label="City" field="city" driverId={driver.id} value={driver.city} />
          <EditableField label="State" field="state" driverId={driver.id} value={driver.state} />
          <EditableField label="Bio" field="bio" driverId={driver.id} value={driver.bio} />
          <EditableField label="Claim Email" field="claim_email" driverId={driver.id} value={driver.claim_email} type="email" />
          <ClaimedToggle driverId={driver.id} isClaimed={driver.is_claimed ?? false} />
        </div>

        {/* Karts */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-800">
            <h2 className="text-sm font-bold text-white">Karts ({karts.length})</h2>
          </div>
          {karts.length === 0 ? (
            <div className="px-6 py-8 text-center">
              <p className="text-zinc-600 text-sm">No karts registered</p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/60">
              {karts.map(kart => (
                <div key={kart.id} className="flex items-center justify-between px-6 py-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="w-8 h-8 rounded flex items-center justify-center text-xs font-black text-white"
                      style={{ backgroundColor: kart.color ?? '#2D2D2D' }}
                    >
                      {kart.car_number ?? '?'}
                    </span>
                    <span className="text-sm text-zinc-300">#{kart.car_number ?? '—'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {kart.is_primary && (
                      <span className="text-[10px] font-bold text-[#E8651A] bg-[#E8651A]/10 border border-[#E8651A]/20 px-1.5 py-0.5 rounded uppercase tracking-wider">Primary</span>
                    )}
                    {!kart.is_active && (
                      <span className="text-[10px] font-bold text-zinc-600 bg-zinc-800 border border-zinc-700 px-1.5 py-0.5 rounded uppercase tracking-wider">Inactive</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Claims */}
        {claims.length > 0 && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-800">
              <h2 className="text-sm font-bold text-white">Profile Claims ({claims.length})</h2>
            </div>
            <div className="divide-y divide-zinc-800/60">
              {claims.map(claim => {
                const STATUS_STYLES: Record<string, string> = {
                  pending: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
                  approved: 'text-green-400 bg-green-400/10 border-green-400/20',
                  rejected: 'text-red-400 bg-red-400/10 border-red-400/20',
                }
                const style = STATUS_STYLES[claim.status] ?? 'text-zinc-400 bg-zinc-800 border-zinc-700'
                return (
                  <div key={claim.id} className="flex items-center justify-between px-6 py-3">
                    <div>
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${style}`}>
                        {claim.status}
                      </span>
                      <p className="text-xs text-zinc-600 mt-1">
                        {new Date(claim.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                    {claim.status === 'pending' && (
                      <a href="/admin/claims" className="text-xs text-[#E8651A] hover:underline">
                        Review →
                      </a>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Right: Track history + results */}
      <div className="space-y-6">
        {/* Track history */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-800">
            <h2 className="text-sm font-bold text-white">Track History ({trackHistory.length})</h2>
          </div>
          {trackHistory.length === 0 ? (
            <div className="px-6 py-8 text-center">
              <p className="text-zinc-600 text-sm">No track history recorded</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-800">
                  <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Track</th>
                  <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Starts</th>
                  <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Wins</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {trackHistory.map(row => (
                  <tr key={row.tenant_id} className="hover:bg-zinc-800/20">
                    <td className="px-6 py-3">
                      <p className="text-sm text-zinc-300">{row.track_name ?? row.tenant_id.slice(0, 8) + '…'}</p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="text-sm font-bold text-white tabular-nums">{row.starts ?? 0}</span>
                    </td>
                    <td className="px-6 py-3 text-right">
                      <span className={`text-sm font-bold tabular-nums ${(row.wins ?? 0) > 0 ? 'text-[#E8651A]' : 'text-zinc-600'}`}>
                        {row.wins ?? 0}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Recent results */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-800">
            <h2 className="text-sm font-bold text-white">Recent Results ({results.length})</h2>
          </div>
          {results.length === 0 ? (
            <div className="px-6 py-8 text-center">
              <p className="text-zinc-600 text-sm">No results on record</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-800">
                  <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Event</th>
                  <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Pos</th>
                  <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {results.map(r => (
                  <tr key={r.id} className="hover:bg-zinc-800/20">
                    <td className="px-6 py-3">
                      <p className="text-sm text-zinc-300 truncate max-w-[180px]">{r.event_name ?? '—'}</p>
                      <p className="text-xs text-zinc-600 mt-0.5">
                        {r.track_name ?? ''}
                        {r.event_date ? ` · ${new Date(r.event_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="text-sm font-bold text-white tabular-nums">
                        {r.finishing_position ?? '—'}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right">
                      <span className="text-sm text-zinc-400 tabular-nums">
                        {r.points_earned ?? '—'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
