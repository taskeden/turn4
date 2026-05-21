'use client'

import { useState, useTransition } from 'react'
import { deleteEvent } from '@/app/actions/events'

interface Props {
  eventId: string
  eventName: string
  variant?: 'inline' | 'menu'
}

export function DeleteEventButton({ eventId, eventName, variant = 'inline' }: Props) {
  const [showModal, setShowModal] = useState(false)
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function handleDelete() {
    setError(null)
    startTransition(async () => {
      const result = await deleteEvent(eventId)
      if (result?.error) {
        setError(result.error)
      }
    })
  }

  const trigger =
    variant === 'menu' ? (
      <button
        onClick={() => setShowModal(true)}
        className="text-xs text-zinc-600 hover:text-red-400 transition-colors"
      >
        Delete Event
      </button>
    ) : (
      <button
        onClick={() => setShowModal(true)}
        className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-red-400 bg-zinc-800/60 hover:bg-red-950/40 border border-transparent hover:border-red-900/40 px-3 py-2 rounded-xl transition-all"
      >
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
        </svg>
        Delete
      </button>
    )

  return (
    <>
      {trigger}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => { if (!pending) setShowModal(false) }}
          />

          {/* Modal */}
          <div className="relative bg-zinc-900 border border-white/[0.08] rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            {/* Icon */}
            <div className="w-11 h-11 rounded-xl bg-red-950/60 border border-red-900/40 flex items-center justify-center mb-5">
              <svg className="w-5 h-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
              </svg>
            </div>

            <h2 className="text-base font-black text-white mb-1">Delete event?</h2>
            <p className="text-sm text-zinc-400 mb-1">
              <span className="text-white font-semibold">&ldquo;{eventName}&rdquo;</span> will be permanently removed.
            </p>
            <p className="text-xs text-zinc-600 mb-5">
              All entries, races, and results will also be deleted. This cannot be undone.
            </p>

            {error && (
              <p className="text-xs text-red-400 bg-red-950/30 border border-red-900/30 rounded-lg px-3 py-2 mb-4">
                {error}
              </p>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setShowModal(false)}
                disabled={pending}
                className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold px-4 py-2.5 rounded-xl text-sm transition-colors disabled:opacity-40"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={pending}
                className="flex-1 bg-red-600 hover:bg-red-500 text-white font-black px-4 py-2.5 rounded-xl text-sm transition-colors disabled:opacity-40"
              >
                {pending ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
