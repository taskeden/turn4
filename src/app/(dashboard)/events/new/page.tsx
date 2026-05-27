'use client'

import { useActionState } from 'react'
import { createEvent } from '@/app/actions/events'

export default function NewEventPage() {
  const [state, action, isPending] = useActionState(createEvent, undefined)
  const fe = state?.fieldErrors ?? {}

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <a href="/events" className="text-sm text-zinc-500 hover:text-zinc-300 mb-2 inline-block">
          ← Back to Events
        </a>
        <h1 className="text-2xl font-bold text-white">Create Event</h1>
        <p className="text-zinc-400 mt-1">
          Set up a points race, test &amp; tune session, or special event.
        </p>
      </div>

      <form action={action} className="space-y-6">
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-6 space-y-5">
          <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Event Details</h2>

          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">
              Event Name <span className="text-[#E8651A]">*</span>
            </label>
            <input
              name="name"
              type="text"
              placeholder="Saturday Night Points Race"
              className={`w-full rounded-xl bg-zinc-800 border px-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#E8651A] focus:border-transparent transition-shadow ${
                fe.name ? 'border-red-500' : 'border-zinc-700'
              }`}
            />
            {fe.name && <p className="text-xs text-red-400 mt-1">{fe.name}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">Event Type</label>
              <select
                name="event_type"
                defaultValue="points_race"
                className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A]"
              >
                <option value="points_race">Points Race Night</option>
                <option value="test_and_tune">Test &amp; Tune</option>
                <option value="practice_session">Practice Session</option>
                <option value="special_event">Special Event</option>
                <option value="endurance">Endurance Race</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">
                Date &amp; Time <span className="text-[#E8651A]">*</span>
              </label>
              <input
                name="event_date"
                type="datetime-local"
                className={`w-full rounded-xl bg-zinc-800 border px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A] ${
                  fe.event_date ? 'border-red-500' : 'border-zinc-700'
                }`}
              />
              {fe.event_date && <p className="text-xs text-red-400 mt-1">{fe.event_date}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">Entry Fee</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 text-sm">$</span>
                <input
                  name="entry_fee"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="25.00"
                  className="w-full rounded-xl bg-zinc-800 border border-zinc-700 pl-8 pr-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#E8651A]"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">Max Entries</label>
              <input
                name="max_entries"
                type="number"
                min="1"
                placeholder="60"
                className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#E8651A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">Notes</label>
            <textarea
              name="description"
              rows={3}
              placeholder="Optional — shown on the public event page..."
              className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#E8651A] resize-none"
            />
          </div>
        </div>

        {/* Server-side error banner */}
        {state?.error && (
          <div className="bg-red-950/40 border border-red-900/40 rounded-xl px-4 py-3 text-sm text-red-400">
            {state.error}
          </div>
        )}

        <div className="flex justify-end gap-3">
          <a
            href="/events"
            className="rounded-xl border border-zinc-700 text-zinc-400 hover:text-white px-5 py-2.5 text-sm transition-colors"
          >
            Cancel
          </a>
          <button
            type="submit"
            disabled={isPending}
            className="rounded-xl text-white font-bold px-6 py-2.5 text-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            style={{ background: '#E8651A' }}
          >
            {isPending ? 'Creating…' : 'Create Event'}
          </button>
        </div>
      </form>
    </div>
  )
}
