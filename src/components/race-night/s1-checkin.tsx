'use client'

import { useTransition, useState, useCallback } from 'react'
import { checkInDriver, undoCheckIn, lockPillDraw, setTechStatus, addWalkUpEntry, advanceToHotLaps } from '@/app/actions/race-night'
import { checkInPreReg } from '@/app/actions/pre-registration'
import { TechChecklist } from './tech-checklist'
import { TECH_CHECKLIST } from '@/lib/constants/dirt-oval'
import type { RaceNightData } from './types'
import type { TechCheckItemId } from '@/lib/constants/dirt-oval'

interface Props {
  data: RaceNightData
}

type Tab = 'checkin' | 'tech'

interface WalkUpForm {
  firstName: string
  lastName: string
  carNumber: string
  classId: string
}

interface LocalStatus {
  isCheckedIn: boolean
  checkedInAt: string | null
}

interface Toast {
  type: 'success' | 'error'
  message: string
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
}

export function Stage1Checkin({ data }: Props) {
  const { event, entries, eventClasses, meta } = data

  // Per-entry optimistic state
  const [localStatuses, setLocalStatuses] = useState<Map<string, LocalStatus>>(new Map())
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set())

  // Pill draw still uses a single transition
  const [pillPending, startPillTransition] = useTransition()

  // UI state
  const [search, setSearch] = useState('')
  const [activeTab, setActiveTab] = useState<Tab>('checkin')
  const [toast, setToast] = useState<Toast | null>(null)

  // Stage advance
  const [hotLapsPending, startHotLapsTransition] = useTransition()
  const [hotLapsError, setHotLapsError] = useState<string | null>(null)

  // Pre-reg check-in
  const [preRegPendingIds, setPreRegPendingIds] = useState<Set<string>>(new Set())
  const [preRegCheckedIn, setPreRegCheckedIn] = useState<Set<string>>(new Set())

  // Tech inspection — optimistic one-click pass/fail
  const [localTech, setLocalTech] = useState<Map<string, 'passed' | 'failed' | 'pending'>>(new Map())
  const [techPendingIds, setTechPendingIds] = useState<Set<string>>(new Set())

  // Walk-up form state
  const [showWalkUp, setShowWalkUp] = useState(false)
  const [walkUpForm, setWalkUpForm] = useState<WalkUpForm>({
    firstName: '',
    lastName: '',
    carNumber: '',
    classId: (eventClasses[0]?.class_id as string | null) ?? '',
  })
  const [walkUpError, setWalkUpError] = useState<string | null>(null)
  const [walkUpPending, startWalkUpTransition] = useTransition()

  // ── Helpers ──────────────────────────────────────────────────────────

  function showToast(type: Toast['type'], message: string) {
    setToast({ type, message })
    setTimeout(() => setToast(null), 3000)
  }

  function isCheckedIn(entryId: string): boolean {
    if (localStatuses.has(entryId)) return localStatuses.get(entryId)!.isCheckedIn
    const entry = entries.find(e => e.id === entryId)
    const s = entry?.status as string | undefined
    return s === 'checked_in' || s === 'confirmed'
  }

  function getCheckedInAt(entryId: string): string | null {
    if (localStatuses.has(entryId)) return localStatuses.get(entryId)!.checkedInAt
    const entry = entries.find(e => e.id === entryId)
    return (entry as { checked_in_at?: string | null }).checked_in_at ?? null
  }

  function addPending(id: string) {
    setPendingIds(prev => new Set(prev).add(id))
  }
  function removePending(id: string) {
    setPendingIds(prev => { const n = new Set(prev); n.delete(id); return n })
  }
  function setLocal(id: string, val: LocalStatus) {
    setLocalStatuses(prev => new Map(prev).set(id, val))
  }
  function clearLocal(id: string) {
    setLocalStatuses(prev => { const n = new Map(prev); n.delete(id); return n })
  }

  // ── Actions ───────────────────────────────────────────────────────────

  const handleCheckIn = useCallback(async (entryId: string) => {
    const now = new Date().toISOString()
    setLocal(entryId, { isCheckedIn: true, checkedInAt: now })
    addPending(entryId)
    const result = await checkInDriver(entryId, event.id)
    removePending(entryId)
    if (result.error) {
      clearLocal(entryId)
      showToast('error', 'Check-in failed: ' + result.error)
    } else {
      showToast('success', 'Driver checked in!')
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event.id])

  const handleUndoCheckIn = useCallback(async (entryId: string) => {
    setLocal(entryId, { isCheckedIn: false, checkedInAt: null })
    addPending(entryId)
    const result = await undoCheckIn(entryId, event.id)
    removePending(entryId)
    if (result.error) {
      clearLocal(entryId)
      showToast('error', 'Undo failed: ' + result.error)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event.id])

  const handlePreRegCheckIn = useCallback(async (regId: string, eventClassId: string) => {
    setPreRegPendingIds(prev => new Set(prev).add(regId))
    const result = await checkInPreReg(regId, event.id, eventClassId)
    setPreRegPendingIds(prev => { const n = new Set(prev); n.delete(regId); return n })
    if (result.error) {
      showToast('error', 'Check-in failed: ' + result.error)
    } else {
      setPreRegCheckedIn(prev => new Set(prev).add(regId))
      showToast('success', 'Driver checked in from pre-registration!')
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event.id])

  function drawPills(classId: string, ecId: string) {
    const classEntries = byClass.get(ecId) ?? []
    const checkedIn = classEntries.filter(e => isCheckedIn(e.id)).map(e => e.id)
    if (checkedIn.length === 0) return
    startPillTransition(() => lockPillDraw(event.id, classId, checkedIn))
  }

  async function handleTechSave(entryId: string, state: Record<string, 'pass' | 'fail' | null>) {
    const passed = TECH_CHECKLIST.filter(i => state[i.id] === 'pass').length
    const failed = TECH_CHECKLIST.filter(i => state[i.id] === 'fail').length
    const summary = passed === TECH_CHECKLIST.length ? 'passed' : failed > 0 ? 'failed' : 'pending'
    setLocalTech(prev => new Map(prev).set(entryId, summary))
    await setTechStatus(event.id, entryId, summary)
  }

  function techStatusOf(entryId: string): 'passed' | 'failed' | 'pending' {
    if (localTech.has(entryId)) return localTech.get(entryId)!
    return (meta.techStatus[entryId] as 'passed' | 'failed' | 'pending' | undefined) ?? 'pending'
  }

  const handleQuickTech = useCallback(async (entryId: string, status: 'passed' | 'failed' | 'pending') => {
    const prevStatus = localTech.get(entryId) ?? (meta.techStatus[entryId] as 'passed' | 'failed' | 'pending' | undefined) ?? 'pending'
    setLocalTech(prev => new Map(prev).set(entryId, status))
    setTechPendingIds(prev => new Set(prev).add(entryId))
    try {
      await setTechStatus(event.id, entryId, status)
    } catch {
      setLocalTech(prev => new Map(prev).set(entryId, prevStatus))
      showToast('error', 'Could not save tech status — try again.')
    } finally {
      setTechPendingIds(prev => { const n = new Set(prev); n.delete(entryId); return n })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event.id, localTech])

  async function handlePassAll() {
    const toPass = checkedInEntries.filter(e => techStatusOf(e.id) !== 'passed')
    if (toPass.length === 0) return
    // Optimistically flip all, then persist sequentially.
    setLocalTech(prev => {
      const n = new Map(prev)
      toPass.forEach(e => n.set(e.id, 'passed'))
      return n
    })
    setTechPendingIds(prev => {
      const n = new Set(prev)
      toPass.forEach(e => n.add(e.id))
      return n
    })
    for (const e of toPass) {
      try {
        await setTechStatus(event.id, e.id, 'passed')
      } catch {
        showToast('error', `Could not pass ${e.drivers ? e.drivers.first_name : 'driver'} — try again.`)
      } finally {
        setTechPendingIds(prev => { const n = new Set(prev); n.delete(e.id); return n })
      }
    }
    showToast('success', `Passed ${toPass.length} driver${toPass.length !== 1 ? 's' : ''} through tech.`)
  }

  function submitWalkUp() {
    if (!walkUpForm.firstName.trim() || !walkUpForm.lastName.trim()) {
      setWalkUpError('First and last name are required.')
      return
    }
    if (!walkUpForm.classId) {
      setWalkUpError('Select a class.')
      return
    }
    const selectedEventClass = eventClasses.find(ec => (ec.class_id as string) === walkUpForm.classId)
    if (!selectedEventClass) {
      setWalkUpError('Invalid class selected.')
      return
    }
    setWalkUpError(null)
    startWalkUpTransition(async () => {
      const result = await addWalkUpEntry(
        event.id,
        selectedEventClass.id,
        walkUpForm.firstName,
        walkUpForm.lastName,
        walkUpForm.carNumber,
      )
      if (result.error) {
        setWalkUpError(result.error)
      } else {
        setShowWalkUp(false)
        showToast('success', 'Walk-up entry added!')
        setWalkUpForm({
          firstName: '',
          lastName: '',
          carNumber: '',
          classId: (eventClasses[0]?.class_id as string | null) ?? '',
        })
      }
    })
  }

  // ── Derived state ─────────────────────────────────────────────────────

  const byClass = new Map<string, typeof entries>()
  for (const ec of eventClasses) {
    byClass.set(ec.id, entries.filter(e => e.event_class_id === ec.id))
  }

  const checkedInCount = entries.filter(e => isCheckedIn(e.id)).length
  const totalEntries = entries.length

  const checkedInEntries = entries.filter(e => isCheckedIn(e.id))
  const techPassed = checkedInEntries.filter(e => techStatusOf(e.id) === 'passed').length
  const techFailed = checkedInEntries.filter(e => techStatusOf(e.id) === 'failed').length

  const filtered = search.trim()
    ? entries.filter(e => {
        const name = e.drivers ? `${e.drivers.first_name} ${e.drivers.last_name}`.toLowerCase() : ''
        const car = (e.car_number ?? '').toLowerCase()
        const q = search.toLowerCase()
        return name.includes(q) || car.includes(q)
      })
    : null

  // ── Render ────────────────────────────────────────────────────────────

  return (
    <div className="p-6 max-w-4xl">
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

      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-black text-white">Gate Check-In</h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            <span className={checkedInCount > 0 ? 'text-green-400 font-bold' : ''}>{checkedInCount}</span>
            {' of '}
            <span className="text-zinc-400">{totalEntries}</span>
            {' drivers checked in'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === 'checkin' && (
            <input
              type="text"
              placeholder="Search driver or car #..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="bg-zinc-900 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#ff5a1f]/50 w-56"
            />
          )}
          <button
            onClick={() => setShowWalkUp(v => !v)}
            className="text-xs font-bold px-3 py-2 rounded-lg bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white transition-all"
          >
            + Walk-Up
          </button>
        </div>
      </div>

      {/* Walk-Up Entry Form */}
      {showWalkUp && (
        <div className="mb-5 bg-zinc-900/80 border border-[#ff5a1f]/30 rounded-xl p-5">
          <h2 className="text-sm font-bold text-white mb-4">Add Walk-Up Entry</h2>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div>
              <label className="block text-xs text-zinc-400 font-semibold mb-1">First Name</label>
              <input
                type="text"
                value={walkUpForm.firstName}
                onChange={e => setWalkUpForm(f => ({ ...f, firstName: e.target.value }))}
                className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#ff5a1f]/50"
                placeholder="First"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 font-semibold mb-1">Last Name</label>
              <input
                type="text"
                value={walkUpForm.lastName}
                onChange={e => setWalkUpForm(f => ({ ...f, lastName: e.target.value }))}
                className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#ff5a1f]/50"
                placeholder="Last"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 font-semibold mb-1">Kart Number</label>
              <input
                type="text"
                value={walkUpForm.carNumber}
                onChange={e => setWalkUpForm(f => ({ ...f, carNumber: e.target.value }))}
                className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#ff5a1f]/50"
                placeholder="e.g. 7"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 font-semibold mb-1">Class</label>
              {eventClasses.length > 0 ? (
                <select
                  value={walkUpForm.classId}
                  onChange={e => setWalkUpForm(f => ({ ...f, classId: e.target.value }))}
                  className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#ff5a1f]/50"
                >
                  {eventClasses.map(ec => (
                    <option key={ec.class_id as string} value={ec.class_id as string}>
                      {(ec.classes as { name: string } | null)?.name ?? 'Unknown'}{ec.entry_fee != null ? ` — $${ec.entry_fee}` : ''}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="w-full bg-zinc-800/50 border border-white/[0.04] rounded-lg px-3 py-2 text-sm text-zinc-600">
                  No classes configured
                </div>
              )}
            </div>
          </div>
          {walkUpError && <p className="text-xs text-red-400 mb-3">{walkUpError}</p>}
          <div className="flex gap-2">
            <button
              onClick={submitWalkUp}
              disabled={walkUpPending}
              className="bg-[#ff5a1f] hover:bg-[#c0312a] text-white font-bold px-4 py-2 rounded-lg text-sm disabled:opacity-50"
            >
              {walkUpPending ? 'Adding…' : 'Add Entry'}
            </button>
            <button
              onClick={() => { setShowWalkUp(false); setWalkUpError(null) }}
              className="bg-zinc-800 text-zinc-400 hover:text-white font-semibold px-4 py-2 rounded-lg text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-5 bg-zinc-900/60 rounded-xl p-1 w-fit">
        <button
          onClick={() => setActiveTab('checkin')}
          className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
            activeTab === 'checkin' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          Check-In
          {checkedInCount > 0 && (
            <span className="ml-2 text-xs bg-green-900/40 text-green-400 px-1.5 py-0.5 rounded">
              {checkedInCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('tech')}
          className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
            activeTab === 'tech' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          Tech Inspection
          {techFailed > 0 && (
            <span className="ml-2 text-xs bg-red-900/40 text-red-400 px-1.5 py-0.5 rounded">
              {techFailed} fail{techFailed !== 1 ? 's' : ''}
            </span>
          )}
          {techFailed === 0 && techPassed > 0 && (
            <span className="ml-2 text-xs bg-green-900/30 text-green-400 px-1.5 py-0.5 rounded">
              {techPassed}/{checkedInCount}
            </span>
          )}
        </button>
      </div>

      {/* Check-In Tab */}
      {activeTab === 'checkin' && (
        <>
          {/* Search results */}
          {filtered && (
            <div className="bg-zinc-900/60 border border-white/[0.06] rounded-xl overflow-hidden mb-6">
              <div className="px-4 py-2 border-b border-white/[0.06] text-xs text-zinc-500 font-semibold">
                {filtered.length} result{filtered.length !== 1 ? 's' : ''}
              </div>
              {filtered.length === 0 ? (
                <div className="px-4 py-6 text-center text-zinc-600 text-sm">No drivers found.</div>
              ) : (
                <div className="divide-y divide-white/[0.04]">
                  {filtered.map(entry => (
                    <EntryRow
                      key={entry.id}
                      entry={entry}
                      checked={isCheckedIn(entry.id)}
                      checkedInAt={getCheckedInAt(entry.id)}
                      isPending={pendingIds.has(entry.id)}
                      pill={meta.pillDraw[entry.id] ?? null}
                      onCheckIn={handleCheckIn}
                      onUndo={handleUndoCheckIn}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Pre-registered drivers */}
          {!filtered && data.preRegistrations && data.preRegistrations.length > 0 && (() => {
            const unconverted = data.preRegistrations.filter(reg => !preRegCheckedIn.has(reg.id))
            if (unconverted.length === 0) return null
            return (
              <div className="mb-5 bg-zinc-900/50 border border-[#ff5a1f]/20 rounded-xl overflow-hidden">
                <div className="px-5 py-3 border-b border-[#ff5a1f]/20 flex items-center gap-3">
                  <h2 className="text-sm font-bold text-white">Pre-Registered</h2>
                  <span className="text-xs bg-[#ff5a1f]/15 text-[#ff5a1f] px-2 py-0.5 rounded font-bold">
                    {unconverted.length} waiting
                  </span>
                </div>
                <div className="divide-y divide-white/[0.04]">
                  {unconverted.map(reg => {
                    // Find the event_class matching reg.class_id
                    const eventClass = eventClasses.find(ec => (ec.class_id as string) === reg.class_id)
                    const isPending = preRegPendingIds.has(reg.id)
                    return (
                      <div key={reg.id} className="flex items-center justify-between px-5 py-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="min-w-0">
                            <span className="text-sm font-semibold text-zinc-300">{reg.driver_name}</span>
                            <p className="text-[10px] text-zinc-600 mt-0.5">{reg.class_name}</p>
                          </div>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#ff5a1f]/10 text-[#ff5a1f] border border-[#ff5a1f]/20 flex-shrink-0">
                            Pre-Reg
                          </span>
                        </div>
                        <button
                          onClick={() => {
                            if (eventClass) {
                              handlePreRegCheckIn(reg.id, eventClass.id)
                            } else {
                              showToast('error', 'Class not found for this event — add the class first.')
                            }
                          }}
                          disabled={isPending || !eventClass}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#ff5a1f]/15 text-[#ff5a1f] hover:bg-[#ff5a1f]/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0 ml-3"
                        >
                          {isPending ? (
                            <>
                              <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                              </svg>
                              Checking in…
                            </>
                          ) : (
                            'Check In'
                          )}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })()}

          {/* Grouped by class */}
          {!filtered && (
            <div className="space-y-4">
              {eventClasses
                .sort((a, b) => (a.classes?.sort_order ?? 0) - (b.classes?.sort_order ?? 0))
                .map(ec => {
                  const classEntries = byClass.get(ec.id) ?? []
                  const checkedCount = classEntries.filter(e => isCheckedIn(e.id)).length
                  const pillLocked = meta.pillDrawLocked[ec.class_id]
                  const className = ec.classes?.name ?? 'Unknown Class'

                  return (
                    <div key={ec.id} className="bg-zinc-900/50 border border-white/[0.06] rounded-xl overflow-hidden">
                      <div className="px-5 py-3 border-b border-white/[0.06] flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <h2 className="text-sm font-bold text-white">{className}</h2>
                          <span className="text-xs text-zinc-600">
                            <span className={checkedCount > 0 ? 'text-green-400 font-semibold' : ''}>{checkedCount}</span>
                            /{classEntries.length}
                          </span>
                        </div>
                        <button
                          onClick={() => drawPills(ec.class_id as string, ec.id)}
                          disabled={pillPending || pillLocked || checkedCount === 0}
                          className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${
                            pillLocked
                              ? 'bg-zinc-800 text-zinc-500 cursor-default'
                              : checkedCount === 0
                              ? 'bg-zinc-800/50 text-zinc-700 cursor-not-allowed'
                              : 'bg-[#ff5a1f]/15 text-[#ff5a1f] hover:bg-[#ff5a1f]/25'
                          }`}
                        >
                          {pillLocked ? '🎱 Pills Drawn' : 'Draw Pills'}
                        </button>
                      </div>

                      {classEntries.length === 0 ? (
                        <div className="px-5 py-6 text-center text-zinc-600 text-sm">
                          No entries in this class.
                          <p className="text-[10px] text-zinc-700 mt-1">Use + Walk-Up to add drivers.</p>
                        </div>
                      ) : (
                        <div className="divide-y divide-white/[0.03]">
                          {classEntries.map(entry => (
                            <EntryRow
                              key={entry.id}
                              entry={entry}
                              checked={isCheckedIn(entry.id)}
                              checkedInAt={getCheckedInAt(entry.id)}
                              isPending={pendingIds.has(entry.id)}
                              pill={meta.pillDraw[entry.id] ?? null}
                              onCheckIn={handleCheckIn}
                              onUndo={handleUndoCheckIn}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
            </div>
          )}
        </>
      )}

      {/* Stage advance — Start Qualifying */}
      {activeTab === 'checkin' && (
        <div className="mt-6 pt-5 border-t border-white/[0.06]">
          {hotLapsError && (
            <p className="text-xs text-red-400 mb-3">{hotLapsError}</p>
          )}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-500">
                {data.checkedInCount === 0
                  ? 'Check in at least one driver to start Qualifying.'
                  : `${data.checkedInCount} driver${data.checkedInCount !== 1 ? 's' : ''} checked in — ready for Qualifying.`}
              </p>
            </div>
            <button
              onClick={() => {
                setHotLapsError(null)
                startHotLapsTransition(async () => {
                  const result = await advanceToHotLaps(event.id)
                  if (result?.error) setHotLapsError(result.error)
                })
              }}
              disabled={hotLapsPending || data.checkedInCount === 0}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-[#ff5a1f] hover:bg-[#c0312a] text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {hotLapsPending ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Starting…
                </>
              ) : data.checkedInCount > 0 ? (
                <>Start Qualifying ({data.checkedInCount} checked in) →</>
              ) : (
                <>Start Qualifying →</>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Tech Inspection Tab */}
      {activeTab === 'tech' && (
        <div className="space-y-3">
          {checkedInEntries.length === 0 ? (
            <div className="bg-zinc-900/50 border border-white/[0.06] rounded-xl px-5 py-12 text-center">
              <p className="text-zinc-600 text-sm">No drivers checked in yet.</p>
            </div>
          ) : (
            <>
              {/* One-click bulk pass */}
              <div className="flex items-center justify-between bg-zinc-900/50 border border-white/[0.06] rounded-xl px-5 py-3">
                <p className="text-xs text-zinc-500">
                  <span className="text-green-400 font-bold">{techPassed}</span>
                  {' of '}
                  <span className="text-zinc-400">{checkedInEntries.length}</span>
                  {' passed tech'}
                  {techFailed > 0 && <span className="text-red-400 font-semibold">{' · '}{techFailed} failed</span>}
                </p>
                <button
                  onClick={handlePassAll}
                  disabled={techPassed === checkedInEntries.length}
                  className="text-xs font-bold px-3 py-1.5 rounded-lg bg-green-600/15 text-green-400 hover:bg-green-600/25 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  ✓ Pass All
                </button>
              </div>

              {checkedInEntries.map(entry => (
                <TechRow
                  key={entry.id}
                  entry={entry}
                  status={techStatusOf(entry.id)}
                  isPending={techPendingIds.has(entry.id)}
                  onPass={() => handleQuickTech(entry.id, 'passed')}
                  onFail={() => handleQuickTech(entry.id, techStatusOf(entry.id) === 'failed' ? 'pending' : 'failed')}
                  onSaveChecklist={handleTechSave}
                />
              ))}
            </>
          )}
        </div>
      )}
    </div>
  )
}

// ── Entry row ──────────────────────────────────────────────────────────────────

interface EntryRowProps {
  entry: {
    id: string
    car_number: string | null
    car_color?: string
    drivers: { first_name: string; last_name: string } | null
  }
  checked: boolean
  checkedInAt: string | null
  isPending: boolean
  pill: number | null
  onCheckIn: (id: string) => void
  onUndo: (id: string) => void
}

function EntryRow({ entry, checked, checkedInAt, isPending, pill, onCheckIn, onUndo }: EntryRowProps) {
  return (
    <div className={`flex items-center justify-between px-5 py-3 transition-colors ${checked ? 'bg-green-950/10' : ''}`}>
      <div className="flex items-center gap-3 min-w-0">
        <span
          className="font-mono text-xs w-7 flex-shrink-0 font-bold"
          style={{ color: entry.car_color ?? '#666666' }}
        >
          {entry.car_number ?? '—'}
        </span>
        <div className="min-w-0">
          <span className={`text-sm font-semibold ${checked ? 'text-white' : 'text-zinc-400'}`}>
            {entry.drivers ? `${entry.drivers.first_name} ${entry.drivers.last_name}` : 'Unknown'}
          </span>
          {checked && checkedInAt && (
            <p className="text-[10px] text-zinc-600 leading-tight mt-0.5">{formatTime(checkedInAt)}</p>
          )}
        </div>
        {checked && (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-900/40 text-green-400 border border-green-900/30 flex-shrink-0">
            Checked In
          </span>
        )}
        {pill != null && (
          <span className="text-xs bg-zinc-800 text-zinc-400 rounded px-1.5 py-0.5 font-mono flex-shrink-0">
            #{pill}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 flex-shrink-0 ml-3">
        {checked ? (
          <>
            <span className="text-green-400 flex-shrink-0">
              {isPending ? (
                <svg className="w-4 h-4 animate-spin text-zinc-500" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </span>
            <button
              onClick={() => onUndo(entry.id)}
              disabled={isPending}
              className="text-[10px] font-semibold text-zinc-600 hover:text-zinc-300 transition-colors disabled:opacity-40 px-2 py-1 rounded hover:bg-zinc-800"
            >
              Undo
            </button>
          </>
        ) : (
          <button
            onClick={() => onCheckIn(entry.id)}
            disabled={isPending}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white transition-all disabled:opacity-50"
          >
            {isPending ? (
              <>
                <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Checking in…
              </>
            ) : (
              'Check In'
            )}
          </button>
        )}
      </div>
    </div>
  )
}

// ── Tech inspection row — one-click pass/fail with optional checklist ───────────

interface TechRowProps {
  entry: {
    id: string
    car_number: string | null
    car_color?: string
    drivers: { first_name: string; last_name: string } | null
  }
  status: 'passed' | 'failed' | 'pending'
  isPending: boolean
  onPass: () => void
  onFail: () => void
  onSaveChecklist: (entryId: string, state: Record<string, 'pass' | 'fail' | null>) => Promise<void>
}

function TechRow({ entry, status, isPending, onPass, onFail, onSaveChecklist }: TechRowProps) {
  const [showChecklist, setShowChecklist] = useState(false)
  const name = entry.drivers ? `${entry.drivers.first_name} ${entry.drivers.last_name}` : 'Unknown'

  const borderClass =
    status === 'passed' ? 'border-green-900/40' : status === 'failed' ? 'border-red-900/40' : 'border-white/[0.06]'

  return (
    <div className={`border rounded-xl overflow-hidden transition-colors ${borderClass}`}>
      <div className={`flex items-center justify-between px-5 py-3 ${status === 'passed' ? 'bg-green-950/10' : status === 'failed' ? 'bg-red-950/10' : ''}`}>
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-mono text-xs w-7 flex-shrink-0 font-bold" style={{ color: entry.car_color ?? '#666666' }}>
            {entry.car_number ?? '—'}
          </span>
          <span className="text-sm font-semibold text-white truncate">{name}</span>
          {status === 'passed' && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-900/40 text-green-400 border border-green-900/30 flex-shrink-0">
              Passed
            </span>
          )}
          {status === 'failed' && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-900/40 text-red-400 border border-red-900/30 flex-shrink-0">
              Failed
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0 ml-3">
          {isPending && (
            <svg className="w-4 h-4 animate-spin text-zinc-500" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          )}
          <button
            onClick={onPass}
            disabled={isPending}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all disabled:opacity-50 ${
              status === 'passed'
                ? 'bg-green-600 text-white'
                : 'bg-green-600/15 text-green-400 hover:bg-green-600/30'
            }`}
          >
            ✓ Pass
          </button>
          <button
            onClick={onFail}
            disabled={isPending}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all disabled:opacity-50 ${
              status === 'failed'
                ? 'bg-red-600 text-white'
                : 'bg-zinc-800 text-zinc-400 hover:bg-red-600/20 hover:text-red-400'
            }`}
          >
            Fail
          </button>
          <button
            onClick={() => setShowChecklist(v => !v)}
            className="text-[10px] font-semibold text-zinc-600 hover:text-zinc-300 transition-colors px-1.5 py-1"
            title="Open the full tech checklist"
          >
            {showChecklist ? 'Hide' : 'Checklist'}
          </button>
        </div>
      </div>

      {showChecklist && (
        <div className="px-3 pb-3 pt-1 border-t border-white/[0.04]">
          <TechChecklist
            entryId={entry.id}
            driverName={name}
            carNumber={entry.car_number}
            initialState={status === 'passed' ? Object.fromEntries(TECH_CHECKLIST.map(i => [i.id as TechCheckItemId, 'pass' as const])) : {}}
            onSave={async (id, state) => { await onSaveChecklist(id, state); setShowChecklist(false) }}
          />
        </div>
      )}
    </div>
  )
}
