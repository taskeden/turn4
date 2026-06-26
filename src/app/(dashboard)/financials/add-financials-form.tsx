'use client'

import { useState, useTransition, useRef } from 'react'
import { saveFinancials } from '@/app/actions/settings'

interface EventOption {
  id: string
  name: string
  event_date: string
}

interface ExistingFinancial {
  event_id: string
  entry_revenue: number
  gate_revenue: number
  other_revenue: number
  total_purse: number
  total_expenses: number
  net_revenue: number
  notes: string | null
}

interface Props {
  events: EventOption[]
  existingByEvent: Record<string, ExistingFinancial>
}

export function AddFinancialsButton({ events, existingByEvent }: Props) {
  const [open, setOpen] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState<EventOption | null>(events[0] ?? null)
  const [pending, startTransition] = useTransition()
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const formRef = useRef<HTMLFormElement>(null)

  const existing = selectedEvent ? existingByEvent[selectedEvent.id] : null

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!formRef.current) return
    const fd = new FormData(formRef.current)
    setError(null)
    setSaved(false)
    startTransition(async () => {
      const result = await saveFinancials(fd)
      if (result.error) {
        setError(result.error)
      } else {
        setSaved(true)
        setTimeout(() => {
          setSaved(false)
          setOpen(false)
        }, 1500)
      }
    })
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-xl bg-[#ff5a1f] hover:brightness-110 text-white font-bold px-4 py-2.5 text-sm transition-all"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
        </svg>
        Add Financials
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-md bg-zinc-900 border border-white/[0.08] rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between">
              <h2 className="text-base font-black text-white">Add Event Financials</h2>
              <button onClick={() => setOpen(false)} className="text-zinc-500 hover:text-white transition-colors">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form ref={formRef} onSubmit={handleSubmit} className="p-6 space-y-4">
              <input type="hidden" name="event_id" value={selectedEvent?.id ?? ''} />

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Event</label>
                <select
                  onChange={e => {
                    const ev = events.find(ev => ev.id === e.target.value)
                    setSelectedEvent(ev ?? null)
                  }}
                  value={selectedEvent?.id ?? ''}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#ff5a1f]"
                >
                  {events.map(ev => (
                    <option key={ev.id} value={ev.id}>
                      {ev.name} — {new Date(`${ev.event_date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Entry Revenue ($)</label>
                  <input
                    name="entry_revenue"
                    type="number"
                    step="0.01"
                    min="0"
                    defaultValue={existing?.entry_revenue ?? ''}
                    placeholder="0.00"
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#ff5a1f] placeholder:text-zinc-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Gate Revenue ($)</label>
                  <input
                    name="gate_revenue"
                    type="number"
                    step="0.01"
                    min="0"
                    defaultValue={existing?.gate_revenue ?? ''}
                    placeholder="0.00"
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#ff5a1f] placeholder:text-zinc-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Purse Paid ($)</label>
                  <input
                    name="total_purse"
                    type="number"
                    step="0.01"
                    min="0"
                    defaultValue={existing?.total_purse ?? ''}
                    placeholder="0.00"
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#ff5a1f] placeholder:text-zinc-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Expenses ($)</label>
                  <input
                    name="total_expenses"
                    type="number"
                    step="0.01"
                    min="0"
                    defaultValue={existing?.total_expenses ?? ''}
                    placeholder="0.00"
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#ff5a1f] placeholder:text-zinc-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Other Revenue ($)</label>
                  <input
                    name="other_revenue"
                    type="number"
                    step="0.01"
                    min="0"
                    defaultValue={existing?.other_revenue ?? ''}
                    placeholder="0.00"
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#ff5a1f] placeholder:text-zinc-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Attendance</label>
                  <input
                    name="spectator_count"
                    type="number"
                    min="0"
                    placeholder="# of spectators"
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#ff5a1f] placeholder:text-zinc-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Notes</label>
                <input
                  name="notes"
                  type="text"
                  defaultValue={existing?.notes ?? ''}
                  placeholder="Optional notes..."
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#ff5a1f] placeholder:text-zinc-600"
                />
              </div>

              {error && <p className="text-sm text-red-400">{error}</p>}
              {saved && <p className="text-sm text-green-400 font-semibold">Saved!</p>}

              <div className="flex gap-3 pt-1">
                <button
                  type="submit"
                  disabled={pending || !selectedEvent}
                  className="flex-1 bg-[#ff5a1f] hover:brightness-110 text-white font-bold py-3 rounded-xl text-sm transition-all disabled:opacity-50"
                >
                  {pending ? 'Saving…' : existing ? 'Update' : 'Save Financials'}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 bg-zinc-800 text-zinc-400 hover:text-white font-semibold rounded-xl text-sm transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
