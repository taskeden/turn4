'use client'

import { useState, useTransition } from 'react'

interface Props {
  trackName: string
  driverCount: number
}

export function NotificationComposer({ trackName, driverCount }: Props) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [audience, setAudience] = useState('all')
  const [pending, startTransition] = useTransition()
  const [sent, setSent] = useState(false)

  function handleSend() {
    if (!message.trim()) return
    startTransition(async () => {
      // Stub: in production this would call a server action to send push/email/SMS
      await new Promise(r => setTimeout(r, 600))
      setSent(true)
      setTimeout(() => {
        setSent(false)
        setOpen(false)
        setMessage('')
      }, 2000)
    })
  }

  const TEMPLATES = [
    { label: 'Registration Open', text: `Registration is open for our next race night! Sign up at turn4.live — see you Saturday!` },
    { label: 'Rain Out', text: `Tonight\'s race at ${trackName} is cancelled due to weather. We\'ll see you next week. Check Facebook for updates.` },
    { label: 'Results Posted', text: `Results from last night\'s race are posted on Turn4. Check your standings at turn4.live!` },
    { label: 'Gates Open', text: `Gates are open at ${trackName}! Hot laps at 6pm, racing at 7pm. See you out here!` },
  ]

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 text-xs font-bold px-3 py-2 rounded-xl bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white transition-colors"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
        </svg>
        Notify Drivers
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-md bg-zinc-900 border border-white/[0.08] rounded-2xl shadow-2xl">
            <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between">
              <div>
                <h2 className="text-base font-black text-white">Notify Your Drivers</h2>
                <p className="text-xs text-zinc-500 mt-0.5">Message goes to {driverCount} registered drivers</p>
              </div>
              <button onClick={() => setOpen(false)} className="text-zinc-500 hover:text-white">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Quick templates */}
              <div>
                <p className="text-xs font-semibold text-zinc-500 mb-2">Quick templates</p>
                <div className="flex flex-wrap gap-2">
                  {TEMPLATES.map(t => (
                    <button
                      key={t.label}
                      onClick={() => setMessage(t.text)}
                      className="text-xs px-2.5 py-1 rounded-lg bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white transition-colors border border-white/[0.06]"
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Audience */}
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Send to</label>
                <select
                  value={audience}
                  onChange={e => setAudience(e.target.value)}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#ff5a1f]"
                >
                  <option value="all">All drivers ({driverCount})</option>
                  <option value="next">Drivers registered for next event</option>
                </select>
              </div>

              {/* Message */}
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">
                  Message
                  <span className="ml-2 font-normal text-zinc-600">{message.length}/160</span>
                </label>
                <textarea
                  rows={4}
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  maxLength={160}
                  placeholder="Type your message..."
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#ff5a1f] resize-none"
                />
              </div>

              {sent ? (
                <div className="bg-green-900/30 border border-green-900/50 rounded-xl px-4 py-3 text-sm text-green-400 font-semibold flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                  Message queued for delivery!
                </div>
              ) : (
                <div className="flex gap-3">
                  <button
                    onClick={handleSend}
                    disabled={pending || !message.trim()}
                    className="flex-1 bg-[#ff5a1f] hover:brightness-110 text-white font-black py-3 rounded-xl text-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {pending ? (
                      <>
                        <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        Sending…
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                        </svg>
                        Send Message
                      </>
                    )}
                  </button>
                  <button onClick={() => setOpen(false)} className="px-4 bg-zinc-800 text-zinc-400 hover:text-white font-semibold rounded-xl text-sm">
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
