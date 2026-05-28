'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { formatDateShort } from '@/lib/utils'
import type { TrackRow } from './page'
import { startImpersonation } from '@/app/actions/impersonate'
import { deleteTrack, toggleTrackSuspend } from '@/app/actions/admin'

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  )
}

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
  )
}

export function TracksTable({ tracks: initialTracks }: { tracks: TrackRow[] }) {
  const [list, setList] = useState<TrackRow[]>(initialTracks)
  const [search, setSearch] = useState('')
  const [isPending, startTransition] = useTransition()
  const [impersonatingId, setImpersonatingId] = useState<string | null>(null)
  const [suspendingId, setSuspendingId] = useState<string | null>(null)

  // Delete modal state
  const [deleteModal, setDeleteModal] = useState<TrackRow | null>(null)
  const [confirmText, setConfirmText] = useState('')
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Toast
  const [toast, setToast] = useState<string | null>(null)
  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(null), 3500)
  }

  function openDeleteModal(track: TrackRow) {
    setDeleteModal(track)
    setConfirmText('')
    setDeleteError(null)
  }

  function closeDeleteModal() {
    if (isDeleting) return
    setDeleteModal(null)
    setConfirmText('')
    setDeleteError(null)
  }

  async function handleDeleteConfirm() {
    if (!deleteModal || confirmText !== deleteModal.name || isDeleting) return
    setIsDeleting(true)
    setDeleteError(null)
    const track = deleteModal
    const res = await deleteTrack(track.id)
    setIsDeleting(false)
    if (res?.error) {
      setDeleteError(res.error)
      return
    }
    setDeleteModal(null)
    setList(prev => prev.filter(t => t.id !== track.id))
    showToast(`"${track.name}" deleted permanently`)
  }

  function handleSuspend(track: TrackRow) {
    setSuspendingId(track.id)
    startTransition(async () => {
      const newActive = !track.is_active
      const res = await toggleTrackSuspend(track.id, newActive)
      setSuspendingId(null)
      if (res?.error) { showToast(`Error: ${res.error}`); return }
      setList(prev => prev.map(t => t.id === track.id ? { ...t, is_active: newActive } : t))
      showToast(newActive ? `"${track.name}" reactivated` : `"${track.name}" suspended`)
    })
  }

  function handleImpersonate(trackId: string) {
    setImpersonatingId(trackId)
    startTransition(() => startImpersonation(trackId))
  }

  const filtered = list.filter((t) => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      t.name.toLowerCase().includes(q) ||
      (t.city ?? '').toLowerCase().includes(q) ||
      (t.state ?? '').toLowerCase().includes(q)
    )
  })

  const canDelete = deleteModal && confirmText === deleteModal.name

  return (
    <>
      <div className="space-y-6 max-w-7xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
            <h1 className="text-3xl font-black text-white tracking-tight">Tracks</h1>
            <p className="text-zinc-500 text-sm mt-1">{list.length.toLocaleString()} tracks on the platform</p>
          </div>
          <Link
            href="/onboarding"
            className="flex items-center gap-2 px-4 py-2.5 bg-[#E8651A] hover:brightness-110 text-black text-sm font-bold rounded-lg transition-all flex-shrink-0 mt-1"
          >
            + Add Track
          </Link>
        </div>

        {/* Search */}
        <div className="relative max-w-sm">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by name, city, or state..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-lg text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors"
          />
        </div>

        {/* Table */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          {filtered.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-zinc-500 text-sm font-medium">No tracks found</p>
              <p className="text-zinc-600 text-xs mt-1">
                {search ? 'Try adjusting your search.' : 'No tracks have been added yet.'}
              </p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-800">
                  <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Name</th>
                  <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Location</th>
                  <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Status</th>
                  <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Drivers</th>
                  <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Events Run</th>
                  <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Last Active</th>
                  <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {filtered.map((track) => (
                  <tr key={track.id} className={`hover:bg-zinc-800/30 transition-colors ${!track.is_active ? 'opacity-60' : ''}`}>
                    <td className="px-6 py-4">
                      <p className="text-sm font-semibold text-white">{track.name}</p>
                      <p className="text-xs text-zinc-600 font-mono mt-0.5">{track.slug}</p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-sm text-zinc-400">
                        {[track.city, track.state].filter(Boolean).join(', ') || '—'}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      {track.is_active ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E8651A] bg-[#E8651A]/10 border border-[#E8651A]/20 px-2 py-0.5 rounded">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#E8651A]" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-400 bg-zinc-800 border border-zinc-700 px-2 py-0.5 rounded">
                          <span className="w-1.5 h-1.5 rounded-full bg-zinc-500" />
                          Suspended
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-right">
                      <span className="text-sm font-bold text-white tabular-nums">{track.driverCount.toLocaleString()}</span>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <span className="text-sm font-bold text-white tabular-nums">{track.eventsRun.toLocaleString()}</span>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <span className="text-sm text-zinc-500">
                        {track.lastEventDate ? formatDateShort(track.lastEventDate) : '—'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <Link href={`/${track.slug}`} className="text-xs font-semibold text-zinc-400 hover:text-white transition-colors">
                          View →
                        </Link>
                        <button
                          onClick={() => handleImpersonate(track.id)}
                          disabled={isPending && impersonatingId === track.id}
                          className="text-xs font-semibold text-amber-400 hover:text-amber-300 transition-colors disabled:opacity-50"
                        >
                          {isPending && impersonatingId === track.id ? 'Loading…' : 'Impersonate →'}
                        </button>
                        <button
                          onClick={() => handleSuspend(track)}
                          disabled={suspendingId === track.id}
                          className={`text-xs font-semibold transition-colors disabled:opacity-50 ${
                            track.is_active
                              ? 'text-zinc-500 hover:text-yellow-400'
                              : 'text-green-400 hover:text-green-300'
                          }`}
                        >
                          {suspendingId === track.id ? '…' : track.is_active ? 'Suspend' : 'Reactivate'}
                        </button>
                        <button
                          onClick={() => openDeleteModal(track)}
                          className="text-zinc-700 hover:text-red-400 transition-colors"
                          title="Delete track"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {filtered.length > 0 && (
          <p className="text-xs text-zinc-600">
            Showing {filtered.length} of {list.length} tracks{search && ` matching "${search}"`}
          </p>
        )}
      </div>

      {/* Delete confirmation modal */}
      {deleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-md shadow-2xl">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center flex-shrink-0">
                  <TrashIcon className="w-5 h-5 text-red-400" />
                </div>
                <div>
                  <h2 className="text-base font-black text-white">Delete Track</h2>
                  <p className="text-xs text-zinc-500">{deleteModal.name}</p>
                </div>
              </div>

              <p className="text-sm text-zinc-300 mb-3">
                Are you sure you want to delete <span className="font-bold text-white">{deleteModal.name}</span>? This will permanently delete:
              </p>
              <ul className="text-xs text-zinc-500 space-y-1 mb-4 pl-4">
                <li>• The track and all its data</li>
                <li>• All events at this track</li>
                <li>• All results at this track</li>
                <li>• All driver registrations</li>
                <li>• All points standings</li>
                <li>• All financial records</li>
                <li>• Tenant memberships for this track</li>
              </ul>
              <p className="text-xs text-red-400 font-semibold mb-4">This cannot be undone.</p>

              <div className="mb-4">
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wide">
                  Type the track name to confirm
                </label>
                <input
                  type="text"
                  value={confirmText}
                  onChange={e => setConfirmText(e.target.value)}
                  placeholder={deleteModal.name}
                  disabled={isDeleting}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-red-500/50 disabled:opacity-50"
                  autoFocus
                />
              </div>

              {deleteError && (
                <p className="text-xs text-red-400 bg-red-900/20 border border-red-900/40 rounded-lg px-3 py-2 mb-4">{deleteError}</p>
              )}
            </div>

            <div className="flex gap-3 px-6 pb-6">
              <button
                onClick={closeDeleteModal}
                disabled={isDeleting}
                className="flex-1 py-2.5 text-sm font-semibold text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={!canDelete || isDeleting}
                className="flex-1 py-2.5 text-sm font-black text-white bg-red-600 hover:bg-red-500 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isDeleting ? 'Deleting…' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-zinc-800 border border-zinc-700 text-white text-sm font-semibold px-5 py-3 rounded-xl shadow-2xl">
          {toast}
        </div>
      )}
    </>
  )
}
