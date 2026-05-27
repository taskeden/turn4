'use client'

import { useState, useTransition } from 'react'
import { notifyEventDrivers, type NotificationType } from '@/app/actions/notifications'

const NOTIFICATION_TYPES: { id: NotificationType; label: string; desc: string; color: string }[] = [
  { id: 'results', label: 'Results Posted', desc: 'Send official results link', color: '#F5C518' },
  { id: 'reminder', label: 'Reminder', desc: "See you at the track!", color: '#2D5A1B' },
  { id: 'rainout', label: 'Rain-out', desc: 'Event cancelled due to weather', color: '#3B82F6' },
  { id: 'postponed', label: 'Postponed', desc: 'New date TBD', color: '#888' },
  { id: 'custom', label: 'Custom', desc: 'Write your own message', color: '#E8651A' },
]

interface Props {
  eventId: string
  eventName: string
  emailCount: number
}

export function NotifyPanel({ eventId, eventName, emailCount }: Props) {
  const [open, setOpen] = useState(false)
  const [type, setType] = useState<NotificationType>('rainout')
  const [customMsg, setCustomMsg] = useState('')
  const [isPending, startTransition] = useTransition()
  const [result, setResult] = useState<{ sent?: number; error?: string } | null>(null)

  function send() {
    setResult(null)
    startTransition(async () => {
      const r = await notifyEventDrivers(eventId, type, customMsg || undefined)
      setResult(r)
      if (!r.error) {
        setTimeout(() => { setOpen(false); setResult(null) }, 2500)
      }
    })
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-white text-sm font-semibold transition-colors"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
        </svg>
        Notify Drivers
        {emailCount > 0 && (
          <span className="text-xs bg-zinc-700 text-zinc-300 rounded-full px-2 py-0.5">{emailCount}</span>
        )}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
              <div>
                <h2 className="text-base font-black text-white">Notify Drivers</h2>
                <p className="text-xs text-zinc-500 mt-0.5">{eventName}</p>
              </div>
              <button onClick={() => setOpen(false)} className="text-zinc-500 hover:text-white text-xl leading-none">&times;</button>
            </div>

            <div className="px-6 py-5 space-y-4">
              {emailCount === 0 ? (
                <div className="text-sm text-zinc-500 py-4 text-center">
                  No drivers have provided email addresses for this event yet.
                </div>
              ) : (
                <>
                  <p className="text-xs text-zinc-500">
                    Will send to <span className="text-white font-bold">{emailCount} driver{emailCount !== 1 ? 's' : ''}</span> who provided an email at registration.
                  </p>

                  <div className="grid grid-cols-2 gap-2">
                    {NOTIFICATION_TYPES.map(nt => (
                      <button
                        key={nt.id}
                        onClick={() => setType(nt.id)}
                        className={`text-left p-3 rounded-xl border transition-colors ${
                          type === nt.id
                            ? 'border-[#E8651A] bg-[#E8651A]/10'
                            : 'border-zinc-800 hover:border-zinc-600'
                        }`}
                      >
                        <div className="text-sm font-bold text-white">{nt.label}</div>
                        <div className="text-xs text-zinc-500 mt-0.5">{nt.desc}</div>
                      </button>
                    ))}
                  </div>

                  {(type === 'custom' || type === 'reminder') && (
                    <div>
                      <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-1.5">
                        {type === 'custom' ? 'Message' : 'Additional notes'} <span className="text-zinc-600 normal-case font-normal">(optional)</span>
                      </label>
                      <textarea
                        value={customMsg}
                        onChange={e => setCustomMsg(e.target.value)}
                        rows={3}
                        placeholder={type === 'custom' ? 'Your message to drivers…' : 'e.g., Gates open at 5pm, hot laps at 6pm'}
                        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-[#E8651A] resize-none"
                      />
                    </div>
                  )}

                  {result?.error && (
                    <div className="px-3 py-2 bg-red-900/30 border border-red-700 rounded-lg text-xs text-red-400">
                      {result.error}
                    </div>
                  )}
                  {result?.sent != null && !result.error && (
                    <div className="px-3 py-2 bg-green-900/30 border border-green-700 rounded-lg text-xs text-green-400">
                      Sent to {result.sent} driver{result.sent !== 1 ? 's' : ''}!
                    </div>
                  )}
                </>
              )}
            </div>

            {emailCount > 0 && (
              <div className="px-6 py-4 border-t border-zinc-800 flex justify-between">
                <button onClick={() => setOpen(false)} className="text-sm text-zinc-400 hover:text-white">Cancel</button>
                <button
                  onClick={send}
                  disabled={isPending || (type === 'custom' && !customMsg.trim())}
                  className="px-5 py-2 bg-[#E8651A] text-white text-sm font-bold rounded-lg hover:bg-[#d45a17] disabled:opacity-40 transition-colors"
                >
                  {isPending ? 'Sending…' : `Send Email`}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
