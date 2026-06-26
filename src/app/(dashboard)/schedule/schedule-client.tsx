'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createScheduledNight, generateSeason, postponeEvent, cancelEvent } from '@/app/actions/schedule'

interface ClassOption {
  id: string
  name: string
  short_name: string | null
  color: string | null
  sort_order: number | null
}

interface EventClassChip {
  class_id: string
  name: string
  short_name: string | null
  color: string | null
}

interface ScheduledEventData {
  id: string
  name: string
  slug: string | null
  status: string
  event_date: string
  gates_open_at: string | null
  race_start_at: string | null
  preRegCount: number
  classes: EventClassChip[]
}

interface Props {
  events: ScheduledEventData[]
  classes: ClassOption[]
}

type CreateTab = 'one_night' | 'season'

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  scheduled: { label: 'Scheduled', cls: 'bg-zinc-800 text-zinc-300 border border-zinc-700' },
  postponed: { label: 'Postponed', cls: 'bg-yellow-950/60 text-yellow-400 border border-yellow-900/40' },
  cancelled: { label: 'Cancelled', cls: 'bg-red-950/60 text-red-400 border border-red-900/40' },
  open: { label: 'Open', cls: 'bg-orange-950/60 text-orange-400 border border-orange-900/40' },
  in_progress: { label: 'In Progress', cls: 'bg-green-950/60 text-green-400 border border-green-900/40' },
  completed: { label: 'Complete', cls: 'bg-green-950/40 text-green-500 border border-green-900/30' },
  complete: { label: 'Complete', cls: 'bg-green-950/40 text-green-500 border border-green-900/30' },
  registration_open: { label: 'Reg Open', cls: 'bg-orange-950/60 text-orange-400 border border-orange-900/40' },
}

function fmtDate(iso: string): { month: string; day: number; weekday: string; year: number } {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00`)
  return {
    month: d.toLocaleDateString('en-US', { month: 'short' }),
    day: d.getDate(),
    weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
    year: d.getFullYear(),
  }
}

function fmtTime(iso: string | null): string | null {
  if (!iso) return null
  return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
}

function isUpcoming(event: ScheduledEventData): boolean {
  return new Date(event.event_date) >= new Date(new Date().setHours(0, 0, 0, 0))
}

interface Toast {
  type: 'success' | 'error'
  message: string
}

export function ScheduleClient({ events, classes }: Props) {
  const router = useRouter()

  // UI state
  const [createTab, setCreateTab] = useState<CreateTab>('one_night')
  const [toast, setToast] = useState<Toast | null>(null)
  const [confirmAction, setConfirmAction] = useState<{ type: 'postpone' | 'cancel'; eventId: string; eventName: string } | null>(null)

  // One-night form
  const [oneForm, setOneForm] = useState({
    name: '',
    eventDate: '',
    gatesOpenAt: '',
    raceStartAt: '',
    notes: '',
    classIds: [] as string[],
  })
  const [oneError, setOneError] = useState<string | null>(null)
  const [onePending, startOneTransition] = useTransition()

  // Season form
  const [seasonForm, setSeasonForm] = useState({
    dayOfWeek: '6',
    startDate: '',
    endDate: '',
    eventNameTemplate: 'Race Night',
    gatesOpenTime: '',
    raceStartTime: '',
    classIds: [] as string[],
  })
  const [seasonError, setSeasonError] = useState<string | null>(null)
  const [seasonPending, startSeasonTransition] = useTransition()
  const [seasonCreated, setSeasonCreated] = useState<number | null>(null)

  // Action pending
  const [actionPending, startActionTransition] = useTransition()

  function showToast(type: Toast['type'], message: string) {
    setToast({ type, message })
    setTimeout(() => setToast(null), 3500)
  }

  function toggleClass(classId: string, current: string[], set: (ids: string[]) => void) {
    if (current.includes(classId)) {
      set(current.filter(id => id !== classId))
    } else {
      set([...current, classId])
    }
  }

  function submitOneNight() {
    if (!oneForm.name.trim()) { setOneError('Event name is required.'); return }
    if (!oneForm.eventDate) { setOneError('Date is required.'); return }
    if (oneForm.classIds.length === 0) { setOneError('Select at least one class.'); return }
    setOneError(null)

    startOneTransition(async () => {
      const result = await createScheduledNight({
        name: oneForm.name.trim(),
        eventDate: oneForm.eventDate,
        gatesOpenAt: oneForm.gatesOpenAt || undefined,
        raceStartAt: oneForm.raceStartAt || undefined,
        classIds: oneForm.classIds,
        notes: oneForm.notes || undefined,
      })
      if (result.error) {
        setOneError(result.error)
      } else {
        showToast('success', `Race night scheduled!`)
        setOneForm({ name: '', eventDate: '', gatesOpenAt: '', raceStartAt: '', notes: '', classIds: [] })
        router.refresh()
      }
    })
  }

  function submitSeason() {
    if (!seasonForm.startDate || !seasonForm.endDate) { setSeasonError('Start and end dates are required.'); return }
    if (!seasonForm.eventNameTemplate.trim()) { setSeasonError('Event name template is required.'); return }
    if (seasonForm.classIds.length === 0) { setSeasonError('Select at least one class.'); return }
    setSeasonError(null)
    setSeasonCreated(null)

    startSeasonTransition(async () => {
      const result = await generateSeason({
        dayOfWeek: parseInt(seasonForm.dayOfWeek, 10),
        startDate: seasonForm.startDate,
        endDate: seasonForm.endDate,
        eventNameTemplate: seasonForm.eventNameTemplate.trim(),
        gatesOpenTime: seasonForm.gatesOpenTime || undefined,
        raceStartTime: seasonForm.raceStartTime || undefined,
        classIds: seasonForm.classIds,
      })
      if (result.error) {
        setSeasonError(result.error)
      } else {
        setSeasonCreated(result.created)
        showToast('success', `${result.created} race nights added to schedule!`)
        setSeasonForm(f => ({ ...f, startDate: '', endDate: '', classIds: [] }))
        router.refresh()
      }
    })
  }

  function handlePostpone(eventId: string, eventName: string) {
    setConfirmAction({ type: 'postpone', eventId, eventName })
  }

  function handleCancel(eventId: string, eventName: string) {
    setConfirmAction({ type: 'cancel', eventId, eventName })
  }

  function confirmDoAction() {
    if (!confirmAction) return
    const { type, eventId, eventName } = confirmAction
    setConfirmAction(null)

    startActionTransition(async () => {
      const result = type === 'postpone'
        ? await postponeEvent(eventId)
        : await cancelEvent(eventId)
      if (result.error) {
        showToast('error', result.error)
      } else {
        showToast('success', `${eventName} ${type === 'postpone' ? 'postponed' : 'cancelled'}.`)
        router.refresh()
      }
    })
  }

  // Group events
  const upcoming = events.filter(e => e.status === 'scheduled' && isUpcoming(e))
  const postponed = events.filter(e => e.status === 'postponed')
  const cancelled = events.filter(e => e.status === 'cancelled')
  const other = events.filter(e => !['scheduled', 'postponed', 'cancelled'].includes(e.status))

  const todayStr = new Date().toISOString().slice(0, 10)

  return (
    <div className="p-6 max-w-6xl">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 text-sm font-semibold px-4 py-2.5 rounded-xl shadow-lg border transition-all ${
          toast.type === 'success'
            ? 'bg-green-900/90 border-green-700/50 text-green-300'
            : 'bg-red-900/90 border-red-700/50 text-red-300'
        }`}>
          {toast.type === 'success' ? '✓ ' : '✕ '}{toast.message}
        </div>
      )}

      {/* Confirm dialog */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#1A1A1A] border border-white/[0.08] rounded-2xl p-6 max-w-sm w-full shadow-2xl">
            <h2 className="text-base font-black text-white mb-2">
              {confirmAction.type === 'postpone' ? 'Postpone Event?' : 'Cancel Event?'}
            </h2>
            <p className="text-sm text-zinc-400 mb-5">
              {confirmAction.type === 'postpone'
                ? `This will mark "${confirmAction.eventName}" as postponed and notify pre-registered drivers and followers.`
                : `This will cancel "${confirmAction.eventName}" and notify pre-registered drivers and followers. This cannot be undone.`}
            </p>
            <div className="flex gap-2">
              <button
                onClick={confirmDoAction}
                className={`flex-1 py-2 rounded-lg text-sm font-bold transition-colors ${
                  confirmAction.type === 'cancel'
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-yellow-600 hover:bg-yellow-700 text-white'
                }`}
              >
                {confirmAction.type === 'postpone' ? 'Yes, Postpone' : 'Yes, Cancel'}
              </button>
              <button
                onClick={() => setConfirmAction(null)}
                className="flex-1 py-2 rounded-lg text-sm font-bold bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white transition-colors"
              >
                Keep It
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-black text-white">Schedule</h1>
        <p className="text-sm text-zinc-500 mt-1">Manage your race nights and season calendar.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

        {/* LEFT: Events list */}
        <div className="space-y-4">

          {/* Upcoming scheduled */}
          {upcoming.length > 0 && (
            <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
              <div className="px-5 py-3 border-b border-white/[0.06]">
                <h2 className="text-xs font-black text-zinc-400 uppercase tracking-widest">Upcoming Nights</h2>
              </div>
              <div className="divide-y divide-white/[0.04]">
                {upcoming.map(ev => (
                  <EventCard
                    key={ev.id}
                    event={ev}
                    todayStr={todayStr}
                    onPostpone={handlePostpone}
                    onCancel={handleCancel}
                    actionPending={actionPending}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Other active events (open, in_progress, etc.) */}
          {other.length > 0 && (
            <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
              <div className="px-5 py-3 border-b border-white/[0.06]">
                <h2 className="text-xs font-black text-zinc-400 uppercase tracking-widest">Active Events</h2>
              </div>
              <div className="divide-y divide-white/[0.04]">
                {other.map(ev => (
                  <EventCard
                    key={ev.id}
                    event={ev}
                    todayStr={todayStr}
                    onPostpone={handlePostpone}
                    onCancel={handleCancel}
                    actionPending={actionPending}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Postponed */}
          {postponed.length > 0 && (
            <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
              <div className="px-5 py-3 border-b border-white/[0.06]">
                <h2 className="text-xs font-black text-zinc-400 uppercase tracking-widest">Postponed</h2>
              </div>
              <div className="divide-y divide-white/[0.04]">
                {postponed.map(ev => (
                  <EventCard
                    key={ev.id}
                    event={ev}
                    todayStr={todayStr}
                    onPostpone={handlePostpone}
                    onCancel={handleCancel}
                    actionPending={actionPending}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Cancelled */}
          {cancelled.length > 0 && (
            <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
              <div className="px-5 py-3 border-b border-white/[0.06]">
                <h2 className="text-xs font-black text-zinc-400 uppercase tracking-widest">Cancelled</h2>
              </div>
              <div className="divide-y divide-white/[0.04]">
                {cancelled.map(ev => (
                  <EventCard
                    key={ev.id}
                    event={ev}
                    todayStr={todayStr}
                    onPostpone={handlePostpone}
                    onCancel={handleCancel}
                    actionPending={actionPending}
                  />
                ))}
              </div>
            </div>
          )}

          {upcoming.length === 0 && other.length === 0 && postponed.length === 0 && cancelled.length === 0 && (
            <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl px-6 py-12 text-center">
              <p className="text-zinc-500 text-sm font-semibold">No events scheduled yet.</p>
              <p className="text-zinc-700 text-xs mt-1">Use the form on the right to add race nights.</p>
            </div>
          )}
        </div>

        {/* RIGHT: Create tools */}
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden self-start">
          {/* Tabs */}
          <div className="flex border-b border-white/[0.06]">
            <button
              onClick={() => setCreateTab('one_night')}
              className={`flex-1 px-4 py-3 text-xs font-black uppercase tracking-widest transition-colors ${
                createTab === 'one_night' ? 'text-[#ff5a1f] border-b-2 border-[#ff5a1f]' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              One Night
            </button>
            <button
              onClick={() => setCreateTab('season')}
              className={`flex-1 px-4 py-3 text-xs font-black uppercase tracking-widest transition-colors ${
                createTab === 'season' ? 'text-[#ff5a1f] border-b-2 border-[#ff5a1f]' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Season Generator
            </button>
          </div>

          <div className="p-5">

            {/* One Night */}
            {createTab === 'one_night' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1.5 uppercase tracking-wide">Event Name</label>
                  <input
                    type="text"
                    value={oneForm.name}
                    onChange={e => setOneForm(f => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Friday Night Showdown"
                    className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#ff5a1f]/50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1.5 uppercase tracking-wide">Date</label>
                  <input
                    type="date"
                    value={oneForm.eventDate}
                    onChange={e => setOneForm(f => ({ ...f, eventDate: e.target.value }))}
                    className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#ff5a1f]/50"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 mb-1.5 uppercase tracking-wide">Gates Open</label>
                    <input
                      type="time"
                      value={oneForm.gatesOpenAt}
                      onChange={e => setOneForm(f => ({ ...f, gatesOpenAt: e.target.value }))}
                      className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#ff5a1f]/50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 mb-1.5 uppercase tracking-wide">Race Start</label>
                    <input
                      type="time"
                      value={oneForm.raceStartAt}
                      onChange={e => setOneForm(f => ({ ...f, raceStartAt: e.target.value }))}
                      className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#ff5a1f]/50"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1.5 uppercase tracking-wide">Classes</label>
                  {classes.length === 0 ? (
                    <p className="text-xs text-zinc-600">No active classes. Add classes in Settings.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {classes.map(cls => {
                        const selected = oneForm.classIds.includes(cls.id)
                        return (
                          <button
                            key={cls.id}
                            type="button"
                            onClick={() => toggleClass(cls.id, oneForm.classIds, ids => setOneForm(f => ({ ...f, classIds: ids })))}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                              selected
                                ? 'border-[#ff5a1f] text-[#ff5a1f] bg-[#ff5a1f]/10'
                                : 'border-white/[0.08] text-zinc-500 hover:text-zinc-300 hover:border-white/20'
                            }`}
                          >
                            {cls.short_name ?? cls.name}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1.5 uppercase tracking-wide">Notes (optional)</label>
                  <textarea
                    value={oneForm.notes}
                    onChange={e => setOneForm(f => ({ ...f, notes: e.target.value }))}
                    rows={2}
                    placeholder="Rain date, special info..."
                    className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#ff5a1f]/50 resize-none"
                  />
                </div>
                {oneError && <p className="text-xs text-red-400">{oneError}</p>}
                <button
                  onClick={submitOneNight}
                  disabled={onePending}
                  className="w-full py-3 rounded-xl text-sm font-black bg-[#ff5a1f] hover:bg-[#c0521a] text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-wide"
                >
                  {onePending ? 'Scheduling…' : 'Schedule Race Night →'}
                </button>
              </div>
            )}

            {/* Season Generator */}
            {createTab === 'season' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1.5 uppercase tracking-wide">Race Day</label>
                  <select
                    value={seasonForm.dayOfWeek}
                    onChange={e => setSeasonForm(f => ({ ...f, dayOfWeek: e.target.value }))}
                    className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#ff5a1f]/50"
                  >
                    {DAY_NAMES.map((day, i) => (
                      <option key={i} value={i}>{day}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 mb-1.5 uppercase tracking-wide">Season Start</label>
                    <input
                      type="date"
                      value={seasonForm.startDate}
                      onChange={e => setSeasonForm(f => ({ ...f, startDate: e.target.value }))}
                      className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#ff5a1f]/50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 mb-1.5 uppercase tracking-wide">Season End</label>
                    <input
                      type="date"
                      value={seasonForm.endDate}
                      onChange={e => setSeasonForm(f => ({ ...f, endDate: e.target.value }))}
                      className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#ff5a1f]/50"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1.5 uppercase tracking-wide">Event Name Template</label>
                  <input
                    type="text"
                    value={seasonForm.eventNameTemplate}
                    onChange={e => setSeasonForm(f => ({ ...f, eventNameTemplate: e.target.value }))}
                    placeholder="Race Night"
                    className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#ff5a1f]/50"
                  />
                  <p className="text-[10px] text-zinc-600 mt-1">Will become "Race Night — Jun 14", etc.</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 mb-1.5 uppercase tracking-wide">Gates Open</label>
                    <input
                      type="time"
                      value={seasonForm.gatesOpenTime}
                      onChange={e => setSeasonForm(f => ({ ...f, gatesOpenTime: e.target.value }))}
                      className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#ff5a1f]/50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 mb-1.5 uppercase tracking-wide">Race Start</label>
                    <input
                      type="time"
                      value={seasonForm.raceStartTime}
                      onChange={e => setSeasonForm(f => ({ ...f, raceStartTime: e.target.value }))}
                      className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#ff5a1f]/50"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1.5 uppercase tracking-wide">Classes</label>
                  {classes.length === 0 ? (
                    <p className="text-xs text-zinc-600">No active classes. Add classes in Settings.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {classes.map(cls => {
                        const selected = seasonForm.classIds.includes(cls.id)
                        return (
                          <button
                            key={cls.id}
                            type="button"
                            onClick={() => toggleClass(cls.id, seasonForm.classIds, ids => setSeasonForm(f => ({ ...f, classIds: ids })))}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                              selected
                                ? 'border-[#ff5a1f] text-[#ff5a1f] bg-[#ff5a1f]/10'
                                : 'border-white/[0.08] text-zinc-500 hover:text-zinc-300 hover:border-white/20'
                            }`}
                          >
                            {cls.short_name ?? cls.name}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
                {seasonError && <p className="text-xs text-red-400">{seasonError}</p>}
                {seasonCreated !== null && (
                  <p className="text-xs text-green-400 font-semibold">{seasonCreated} race nights added to the schedule.</p>
                )}
                <button
                  onClick={submitSeason}
                  disabled={seasonPending}
                  className="w-full py-3 rounded-xl text-sm font-black bg-[#ff5a1f] hover:bg-[#c0521a] text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-wide"
                >
                  {seasonPending ? 'Generating…' : 'Generate Season →'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Event Card ────────────────────────────────────────────────────────────────

interface EventCardProps {
  event: ScheduledEventData
  todayStr: string
  onPostpone: (id: string, name: string) => void
  onCancel: (id: string, name: string) => void
  actionPending: boolean
}

function EventCard({ event, todayStr, onPostpone, onCancel, actionPending }: EventCardProps) {
  const { month, day, weekday } = fmtDate(event.event_date)
  const gatesTime = fmtTime(event.gates_open_at)
  const raceTime = fmtTime(event.race_start_at)
  const statusCfg = STATUS_LABELS[event.status] ?? { label: event.status, cls: 'bg-zinc-800 text-zinc-400' }
  const isToday = event.event_date.slice(0, 10) === todayStr
  const isActionable = !['cancelled'].includes(event.status)
  const isRaceNightReady = ['scheduled', 'open', 'registration_open', 'in_progress'].includes(event.status) &&
    event.event_date.slice(0, 10) >= todayStr

  return (
    <div className={`flex items-start px-5 py-4 gap-4 group ${isToday ? 'bg-[#ff5a1f]/[0.04]' : ''}`}>
      {/* Date */}
      <div className="text-center w-10 flex-shrink-0">
        <div className="text-[9px] font-black text-zinc-600 uppercase">{weekday}</div>
        <div className="text-[9px] font-black text-zinc-600 uppercase">{month}</div>
        <div className="text-2xl font-black text-white leading-none">{day}</div>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap mb-1">
          <span className="text-sm font-bold text-white truncate">{event.name}</span>
          {isToday && (
            <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-[#ff5a1f]/20 text-[#ff5a1f] uppercase tracking-wide">
              Tonight
            </span>
          )}
        </div>

        {/* Class chips */}
        <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
          {event.classes.map(cls => (
            <span
              key={cls.class_id}
              className="text-[10px] font-bold px-1.5 py-0.5 rounded border uppercase tracking-wide"
              style={{
                color: cls.color ?? '#888',
                borderColor: `${cls.color ?? '#888'}40`,
                background: `${cls.color ?? '#888'}12`,
              }}
            >
              {cls.short_name ?? cls.name}
            </span>
          ))}
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${statusCfg.cls}`}>
            {statusCfg.label}
          </span>
        </div>

        {/* Times and pre-reg */}
        <div className="flex items-center gap-3 flex-wrap text-[10px] text-zinc-600">
          {gatesTime && <span>Gates {gatesTime}</span>}
          {raceTime && <span>Race {raceTime}</span>}
          {event.preRegCount > 0 && (
            <span className="text-zinc-500">
              <span className="font-bold text-zinc-300">{event.preRegCount}</span> pre-registered
            </span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1.5 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
        {isRaceNightReady && (
          <a
            href={`/race-night/${event.id}`}
            className="text-[10px] font-black px-2.5 py-1.5 rounded-lg bg-[#ff5a1f] text-white hover:bg-[#c0521a] transition-colors uppercase tracking-wide whitespace-nowrap"
          >
            Race Night →
          </a>
        )}
        {isActionable && event.status !== 'postponed' && (
          <button
            onClick={() => onPostpone(event.id, event.name)}
            disabled={actionPending}
            className="text-[10px] font-bold px-2.5 py-1.5 rounded-lg bg-yellow-950/60 text-yellow-400 hover:bg-yellow-950 border border-yellow-900/40 transition-colors disabled:opacity-40"
          >
            Postpone
          </button>
        )}
        {isActionable && (
          <button
            onClick={() => onCancel(event.id, event.name)}
            disabled={actionPending}
            className="text-[10px] font-bold px-2.5 py-1.5 rounded-lg bg-red-950/40 text-red-400 hover:bg-red-950/80 border border-red-900/30 transition-colors disabled:opacity-40"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  )
}
