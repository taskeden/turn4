'use client'

import { useState, useTransition } from 'react'
import QRCode from 'react-qr-code'
import { approveEntry, removeEntry } from '@/app/actions/registration'

interface EntryRow {
  id: string
  car_number: string | null
  status: string
  waiver_signed: boolean
  created_at: string
  drivers: { first_name: string; last_name: string } | null
  event_classes: { classes: { name: string } | null } | null
}

interface Props {
  eventId: string
  eventSlug: string | null
  trackSlug: string
  eventStatus: string
  eventName: string
  entries: EntryRow[]
  onStatusChange: (status: string) => void
}

export function RegistrationPanel({
  eventId,
  eventSlug,
  trackSlug,
  eventStatus,
  eventName,
  entries,
}: Props) {
  const [copied, setCopied] = useState(false)
  const [showQR, setShowQR] = useState(false)
  const [pending, startTransition] = useTransition()
  const [localEntries, setLocalEntries] = useState<EntryRow[]>(entries)
  const [entryError, setEntryError] = useState<string | null>(null)

  const regUrl = eventSlug
    ? `https://www.turn4.live/${trackSlug}/register/${eventSlug}`
    : null

  const shareMessage = `Registration is open for ${eventName}!\n\nSign up at ${regUrl ?? 'turn4.live'} — entry fee $30, paid at the gate.`

  function copyLink() {
    if (!regUrl) return
    navigator.clipboard.writeText(regUrl).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  function copyMessage() {
    navigator.clipboard.writeText(shareMessage)
  }

  function share() {
    if (typeof navigator.share === 'function' && regUrl) {
      navigator.share({ title: `${eventName} Registration`, url: regUrl }).catch(() => null)
    } else {
      copyLink()
    }
  }

  function handleApprove(entryId: string) {
    setEntryError(null)
    startTransition(async () => {
      const result = await approveEntry(entryId, eventId)
      if (result.error) {
        setEntryError(result.error)
      } else {
        setLocalEntries((prev) =>
          prev.map((e) => (e.id === entryId ? { ...e, status: 'confirmed' } : e))
        )
      }
    })
  }

  function handleRemove(entryId: string) {
    if (!confirm('Remove this entry?')) return
    setEntryError(null)
    startTransition(async () => {
      const result = await removeEntry(entryId, eventId)
      if (result.error) {
        setEntryError(result.error)
      } else {
        setLocalEntries((prev) => prev.filter((e) => e.id !== entryId))
      }
    })
  }

  // Count by class
  const classCounts = localEntries.reduce<Record<string, { name: string; count: number }>>((acc, e) => {
    const className = e.event_classes?.classes?.name ?? 'Unknown'
    if (!acc[className]) acc[className] = { name: className, count: 0 }
    acc[className].count++
    return acc
  }, {})

  const pendingCount = localEntries.filter((e) => e.status === 'pending').length
  const confirmedCount = localEntries.filter((e) => e.status === 'confirmed').length

  const statusColor: Record<string, string> = {
    pending: 'bg-zinc-800 text-zinc-400',
    confirmed: 'bg-green-950/60 text-green-400 border border-green-900/40',
    scratched: 'bg-red-950/60 text-red-400',
    checked_in: 'bg-blue-950/60 text-blue-400',
  }

  return (
    <div className="space-y-4">
      {/* Registration link */}
      {regUrl && (
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between">
            <div>
              <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Registration Link</h2>
              <p className="text-[10px] text-zinc-600 mt-0.5">Share this with drivers to register online</p>
            </div>
            <span className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
              eventStatus === 'open' || eventStatus === 'in_progress'
                ? 'bg-green-950/60 text-green-400 border border-green-900/40'
                : 'bg-zinc-800 text-zinc-500'
            }`}>
              {eventStatus === 'open' || eventStatus === 'in_progress' ? 'Open' : 'Closed'}
            </span>
          </div>

          <div className="p-6 space-y-4">
            {/* URL + actions */}
            <div className="flex items-center gap-2 bg-zinc-800/60 border border-white/[0.06] rounded-xl px-4 py-3">
              <span className="text-sm text-zinc-300 flex-1 truncate font-mono text-xs">{regUrl}</span>
              <button
                onClick={copyLink}
                className="flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-700 hover:bg-zinc-600 px-3 py-1.5 rounded-lg transition-colors flex-shrink-0"
              >
                {copied ? (
                  <>
                    <svg className="w-3.5 h-3.5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                    </svg>
                    <span className="text-green-400">Copied</span>
                  </>
                ) : (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    Copy
                  </>
                )}
              </button>
              <button
                onClick={share}
                className="flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-700 hover:bg-zinc-600 px-3 py-1.5 rounded-lg transition-colors flex-shrink-0"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
                Share
              </button>
            </div>

            {/* QR toggle */}
            <button
              onClick={() => setShowQR((v) => !v)}
              className="flex items-center gap-2 text-xs font-semibold text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 013.75 9.375v-4.5zM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 01-1.125-1.125v-4.5zM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0113.5 9.375v-4.5z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 6.75h.75v.75h-.75v-.75zM6.75 16.5h.75v.75h-.75v-.75zM16.5 6.75h.75v.75h-.75v-.75z" />
              </svg>
              {showQR ? 'Hide QR Code' : 'Show QR Code'}
            </button>

            {showQR && (
              <div className="flex flex-col items-center gap-3 pt-2">
                <div className="bg-white p-4 rounded-xl">
                  <QRCode value={regUrl} size={160} />
                </div>
                <p className="text-[10px] text-zinc-600">Print or screenshot to share at pit lane</p>
              </div>
            )}

            {/* Promo message */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">Message to Share</p>
                <button
                  onClick={copyMessage}
                  className="text-xs text-zinc-600 hover:text-zinc-300 transition-colors"
                >
                  Copy text
                </button>
              </div>
              <div className="bg-zinc-800/50 border border-white/[0.05] rounded-xl px-4 py-3 text-xs text-zinc-400 leading-relaxed whitespace-pre-wrap">
                {shareMessage}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Entries */}
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.06]">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Entries</h2>
            <div className="flex items-center gap-3">
              {confirmedCount > 0 && (
                <span className="text-xs text-green-400 font-semibold">{confirmedCount} confirmed</span>
              )}
              {pendingCount > 0 && (
                <span className="text-xs text-zinc-500">{pendingCount} pending</span>
              )}
              <span className="text-xs text-zinc-600">{localEntries.length} total</span>
            </div>
          </div>

          {/* Class counts */}
          {Object.keys(classCounts).length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {Object.values(classCounts).map((c) => (
                <span key={c.name} className="text-[10px] font-bold text-zinc-500 bg-zinc-800 px-2 py-0.5 rounded-full">
                  {c.name}: {c.count}
                </span>
              ))}
            </div>
          )}
        </div>

        {entryError && (
          <div className="px-6 py-2 bg-red-950/30 border-b border-red-900/30 text-xs text-red-400">{entryError}</div>
        )}

        {localEntries.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-zinc-600 text-sm">No entries yet.</p>
            <p className="text-zinc-700 text-xs mt-1">Share the registration link to start collecting entries.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.04]">
                  <th className="text-left px-6 py-2.5 text-xs font-medium text-zinc-600 uppercase tracking-wider w-14">#</th>
                  <th className="text-left px-6 py-2.5 text-xs font-medium text-zinc-600 uppercase tracking-wider">Driver</th>
                  <th className="text-left px-4 py-2.5 text-xs font-medium text-zinc-600 uppercase tracking-wider">Class</th>
                  <th className="text-left px-4 py-2.5 text-xs font-medium text-zinc-600 uppercase tracking-wider">Status</th>
                  <th className="text-left px-4 py-2.5 text-xs font-medium text-zinc-600 uppercase tracking-wider">Time</th>
                  <th className="px-4 py-2.5 w-24" />
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.03]">
                {localEntries.map((entry) => {
                  const registeredAt = new Date(entry.created_at)
                  return (
                    <tr key={entry.id} className="hover:bg-white/[0.01] transition-colors">
                      <td className="px-6 py-3 text-zinc-400 font-mono font-bold">{entry.car_number ?? '—'}</td>
                      <td className="px-6 py-3">
                        <span className="font-semibold text-white">
                          {entry.drivers
                            ? `${entry.drivers.first_name} ${entry.drivers.last_name}`
                            : 'Unknown'}
                        </span>
                        {entry.waiver_signed && (
                          <span className="ml-2 text-[10px] text-green-500 font-medium">✓ waiver</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-zinc-400 text-xs">
                        {entry.event_classes?.classes?.name ?? '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded ${statusColor[entry.status] ?? 'bg-zinc-800 text-zinc-400'}`}>
                          {entry.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-600">
                        {registeredAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        {' '}
                        {registeredAt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 justify-end">
                          {entry.status === 'pending' && (
                            <button
                              onClick={() => handleApprove(entry.id)}
                              disabled={pending}
                              className="text-xs font-semibold text-green-400 hover:text-green-300 bg-green-950/40 hover:bg-green-950/60 border border-green-900/40 px-2.5 py-1 rounded-lg transition-colors disabled:opacity-50"
                            >
                              Approve
                            </button>
                          )}
                          <button
                            onClick={() => handleRemove(entry.id)}
                            disabled={pending}
                            className="text-xs text-zinc-600 hover:text-red-400 transition-colors disabled:opacity-50"
                          >
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
