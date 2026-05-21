'use client'

import { useState, useTransition } from 'react'
import { updateEventStatus, addEventEntry } from '@/app/actions/events'

const STATUS_FLOW: Record<string, { next: string; label: string; color: string }> = {
  draft: { next: 'published', label: 'Publish', color: 'bg-zinc-700 text-zinc-200 hover:bg-zinc-600' },
  published: { next: 'open', label: 'Open Registration', color: 'bg-blue-900/60 text-blue-300 hover:bg-blue-900' },
  open: { next: 'in_progress', label: 'Start Race Night', color: 'bg-yellow-900/60 text-yellow-300 hover:bg-yellow-900' },
  in_progress: { next: 'completed', label: 'Complete Event', color: 'bg-green-900/60 text-green-300 hover:bg-green-900' },
}

interface Props {
  eventId: string
  currentStatus: string
  eventClasses: { id: string; classes: { id: string; name: string } | null }[]
}

export function EventActions({ eventId, currentStatus, eventClasses }: Props) {
  const [pending, startTransition] = useTransition()
  const [showAddEntry, setShowAddEntry] = useState(false)
  const [entryForm, setEntryForm] = useState({
    firstName: '',
    lastName: '',
    carNumber: '',
    eventClassId: eventClasses[0]?.id ?? '',
  })
  const [entryError, setEntryError] = useState<string | null>(null)
  const [entrySuccess, setEntrySuccess] = useState(false)

  const nextStatus = STATUS_FLOW[currentStatus]

  function handleStatusChange() {
    if (!nextStatus) return
    startTransition(() => updateEventStatus(eventId, nextStatus.next))
  }

  function submitEntry() {
    if (!entryForm.firstName.trim() || !entryForm.lastName.trim()) {
      setEntryError('First and last name are required.')
      return
    }
    setEntryError(null)
    startTransition(async () => {
      const result = await addEventEntry(
        eventId,
        entryForm.eventClassId,
        entryForm.firstName,
        entryForm.lastName,
        entryForm.carNumber,
      )
      if (result.error) {
        setEntryError(result.error)
      } else {
        setEntrySuccess(true)
        setEntryForm({ firstName: '', lastName: '', carNumber: '', eventClassId: eventClasses[0]?.id ?? '' })
        setTimeout(() => setEntrySuccess(false), 2000)
      }
    })
  }

  return (
    <div className="space-y-3">
      {/* Action buttons row */}
      <div className="flex items-center gap-3 flex-wrap">
        {/* Start Race Night — always visible */}
        <a
          href={`/race-night/${eventId}`}
          className="flex items-center gap-2 bg-[#E03A2F] hover:bg-[#c0312a] text-white font-bold px-4 py-2.5 rounded-xl text-sm transition-colors"
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 010 1.972l-11.54 6.347a1.125 1.125 0 01-1.667-.986V5.653z" />
          </svg>
          Race Night
        </a>

        {/* Add Entry */}
        <button
          onClick={() => setShowAddEntry(v => !v)}
          className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold px-4 py-2.5 rounded-xl text-sm transition-colors"
        >
          + Add Entry
        </button>

        {/* Status progression */}
        {nextStatus && (
          <button
            onClick={handleStatusChange}
            disabled={pending}
            className={`font-bold px-4 py-2.5 rounded-xl text-sm transition-colors disabled:opacity-50 ${nextStatus.color}`}
          >
            {pending ? 'Saving…' : nextStatus.label}
          </button>
        )}

        {/* Cancel event */}
        {currentStatus !== 'completed' && currentStatus !== 'cancelled' && (
          <button
            onClick={() => startTransition(() => updateEventStatus(eventId, 'cancelled'))}
            disabled={pending}
            className="text-xs text-zinc-600 hover:text-red-400 transition-colors ml-auto"
          >
            Cancel Event
          </button>
        )}
      </div>

      {/* Add Entry form */}
      {showAddEntry && (
        <div className="bg-zinc-900/80 border border-white/[0.06] rounded-xl p-5">
          <h3 className="text-sm font-bold text-white mb-4">Add Entry</h3>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div>
              <label className="block text-xs text-zinc-400 font-semibold mb-1">First Name</label>
              <input
                type="text"
                value={entryForm.firstName}
                onChange={e => setEntryForm(f => ({ ...f, firstName: e.target.value }))}
                className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E03A2F]/50"
                placeholder="First"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 font-semibold mb-1">Last Name</label>
              <input
                type="text"
                value={entryForm.lastName}
                onChange={e => setEntryForm(f => ({ ...f, lastName: e.target.value }))}
                className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E03A2F]/50"
                placeholder="Last"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 font-semibold mb-1">Car Number</label>
              <input
                type="text"
                value={entryForm.carNumber}
                onChange={e => setEntryForm(f => ({ ...f, carNumber: e.target.value }))}
                className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E03A2F]/50"
                placeholder="e.g. 7"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 font-semibold mb-1">Class</label>
              {eventClasses.length > 0 ? (
                <select
                  value={entryForm.eventClassId}
                  onChange={e => setEntryForm(f => ({ ...f, eventClassId: e.target.value }))}
                  className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                >
                  {eventClasses.map(ec => (
                    <option key={ec.id} value={ec.id}>{ec.classes?.name ?? ec.id}</option>
                  ))}
                </select>
              ) : (
                <div className="bg-zinc-800/50 border border-white/[0.04] rounded-lg px-3 py-2 text-sm text-zinc-600">
                  No classes — add classes on Events page
                </div>
              )}
            </div>
          </div>
          {entryError && <p className="text-xs text-red-400 mb-3">{entryError}</p>}
          {entrySuccess && <p className="text-xs text-green-400 mb-3">Entry added!</p>}
          <div className="flex gap-2">
            <button
              onClick={submitEntry}
              disabled={pending || eventClasses.length === 0}
              className="bg-[#E03A2F] hover:bg-[#c0312a] text-white font-bold px-4 py-2 rounded-lg text-sm disabled:opacity-50"
            >
              {pending ? 'Adding…' : 'Add Entry'}
            </button>
            <button
              onClick={() => { setShowAddEntry(false); setEntryError(null) }}
              className="bg-zinc-800 text-zinc-400 hover:text-white font-semibold px-4 py-2 rounded-lg text-sm"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
