'use client'

import { useState } from 'react'
import { deleteTrack } from '@/app/actions/admin'

export interface RecentTrackItem {
  id: string
  name: string
  slug: string
  primaryColor: string | null
  city: string | null
  state: string | null
}

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
  )
}

export function RecentTracksSection({ tracks: initial }: { tracks: RecentTrackItem[] }) {
  const [list, setList] = useState(initial)
  const [modal, setModal] = useState<RecentTrackItem | null>(null)
  const [confirmText, setConfirmText] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  async function handleDeleteConfirm() {
    if (!modal || confirmText !== modal.name || isDeleting) return
    setIsDeleting(true)
    setDeleteError(null)
    const track = modal
    const res = await deleteTrack(track.id)
    setIsDeleting(false)
    if (res?.error) { setDeleteError(res.error); return }
    setModal(null)
    setList(prev => prev.filter(t => t.id !== track.id))
    showToast(`"${track.name}" deleted`)
  }

  if (list.length === 0) {
    return <p className="text-zinc-700 text-sm py-4 text-center border border-zinc-800 rounded-lg">No tracks yet</p>
  }

  return (
    <>
      <div className="space-y-2">
        {list.map((t) => (
          <div key={t.id} className="bg-zinc-900 border border-zinc-800 rounded-lg p-3.5 flex items-center justify-between group">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: t.primaryColor ?? '#ff5a1f' }} />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">{t.name}</p>
                {(t.city || t.state) && (
                  <p className="text-xs text-zinc-600">{[t.city, t.state].filter(Boolean).join(', ')}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <a href={`/${t.slug}`} className="text-xs text-[#ff5a1f] hover:text-green-400 transition-colors">View →</a>
              <button
                onClick={() => { setModal(t); setConfirmText(''); setDeleteError(null) }}
                className="text-zinc-700 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                title="Delete track"
              >
                <TrashIcon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-md shadow-2xl">
            <div className="p-6">
              <h2 className="text-base font-black text-white mb-2">Delete Track</h2>
              <p className="text-sm text-zinc-300 mb-3">
                Permanently delete <span className="font-bold text-white">{modal.name}</span> and all its data?
              </p>
              <p className="text-xs text-red-400 font-semibold mb-4">This cannot be undone.</p>
              <div className="mb-4">
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wide">
                  Type the track name to confirm
                </label>
                <input
                  type="text"
                  value={confirmText}
                  onChange={e => setConfirmText(e.target.value)}
                  placeholder={modal.name}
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
                onClick={() => { if (!isDeleting) setModal(null) }}
                disabled={isDeleting}
                className="flex-1 py-2.5 text-sm font-semibold text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={confirmText !== modal.name || isDeleting}
                className="flex-1 py-2.5 text-sm font-black text-white bg-red-600 hover:bg-red-500 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isDeleting ? 'Deleting…' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-zinc-800 border border-zinc-700 text-white text-sm font-semibold px-5 py-3 rounded-xl shadow-2xl">
          {toast}
        </div>
      )}
    </>
  )
}
