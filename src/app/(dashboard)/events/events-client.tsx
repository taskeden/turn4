'use client'

import { useState } from 'react'
import { formatDateShort } from '@/lib/utils'

type EventRow = {
  id: string
  name: string
  event_date: string
  event_type: string
  status: string
  event_classes?: { id: string; classes: { name: string } | null }[]
}

const STATUS_BADGE: Record<string, string> = {
  open: 'bg-green-900/50 text-green-400 border border-green-900/40',
  in_progress: 'bg-red-900/50 text-red-400 border border-red-900/40',
  completed: 'bg-zinc-700 text-zinc-300',
  cancelled: 'bg-zinc-800 text-zinc-500',
  draft: 'bg-zinc-800 text-zinc-500',
  published: 'bg-blue-900/40 text-blue-300',
}

const STATUS_LABEL: Record<string, string> = {
  open: 'Open',
  in_progress: 'Live',
  completed: 'Complete',
  cancelled: 'Cancelled',
  draft: 'Draft',
  published: 'Published',
}

type Tab = 'all' | 'upcoming' | 'past'

export function EventsClient({ events }: { events: EventRow[] }) {
  const [activeTab, setActiveTab] = useState<Tab>('all')
  const now = new Date()

  const filtered = events.filter(e => {
    const eventDate = new Date(e.event_date)
    if (activeTab === 'upcoming') return eventDate >= now && e.status !== 'completed' && e.status !== 'cancelled'
    if (activeTab === 'past') return e.status === 'completed' || eventDate < now
    return true
  })

  return (
    <>
      {/* Filter tabs */}
      <div className="flex gap-1 mb-5 bg-zinc-900/60 rounded-xl p-1 w-fit">
        {(['all', 'upcoming', 'past'] as Tab[]).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-sm font-bold capitalize transition-all ${
              activeTab === tab
                ? 'bg-zinc-800 text-white'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-zinc-500 text-sm">No {activeTab === 'all' ? '' : activeTab} events yet.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.06]">
                <th className="text-left px-6 py-3 text-xs font-bold text-zinc-600 uppercase tracking-widest">Event</th>
                <th className="text-left px-6 py-3 text-xs font-bold text-zinc-600 uppercase tracking-widest">Date</th>
                <th className="text-left px-6 py-3 text-xs font-bold text-zinc-600 uppercase tracking-widest">Type</th>
                <th className="text-left px-6 py-3 text-xs font-bold text-zinc-600 uppercase tracking-widest">Classes</th>
                <th className="text-left px-6 py-3 text-xs font-bold text-zinc-600 uppercase tracking-widest">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {filtered.map((event) => {
                const classes = (event.event_classes ?? [])
                  .map(ec => ec.classes?.name)
                  .filter(Boolean)
                  .join(', ')
                return (
                  <tr key={event.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4">
                      <a href={`/events/${event.id}`} className="text-white hover:text-[#E03A2F] font-semibold transition-colors">
                        {event.name}
                      </a>
                    </td>
                    <td className="px-6 py-4 text-zinc-400">{formatDateShort(event.event_date)}</td>
                    <td className="px-6 py-4 text-zinc-400 capitalize">{event.event_type.replace(/_/g, ' ')}</td>
                    <td className="px-6 py-4 text-zinc-500 text-xs">{classes || '—'}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${STATUS_BADGE[event.status] ?? 'bg-zinc-800 text-zinc-400'}`}>
                        {STATUS_LABEL[event.status] ?? event.status}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  )
}
