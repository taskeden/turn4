'use client'

import { useState, useTransition } from 'react'
import { sendTrackAnnouncement, type TrackAnnouncement } from '@/app/actions/announcements-track'

interface Props {
  initialAnnouncements: TrackAnnouncement[]
  followerCount: number
}

export function AnnouncementsClient({ initialAnnouncements, followerCount }: Props) {
  const [announcements, setAnnouncements] = useState(initialAnnouncements)
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [pending, startTransition] = useTransition()
  const [result, setResult] = useState<{ ok?: string; error?: string } | null>(null)

  function handleSend(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !message.trim()) return
    setResult(null)
    startTransition(async () => {
      const res = await sendTrackAnnouncement(title.trim(), message.trim())
      if (res.error) {
        setResult({ error: res.error })
      } else {
        setResult({ ok: `Sent to ${res.notified ?? 0} follower${res.notified === 1 ? '' : 's'}` })
        const newAnn: TrackAnnouncement = {
          id: crypto.randomUUID(),
          title: title.trim(),
          message: message.trim(),
          created_at: new Date().toISOString(),
        }
        setAnnouncements(prev => [newAnn, ...prev])
        setTitle('')
        setMessage('')
      }
    })
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      {/* Compose panel */}
      <div className="lg:col-span-2">
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-white/[0.06]">
            <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Send Announcement</h2>
          </div>
          <form onSubmit={handleSend} className="p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm">
              <div className="w-2 h-2 rounded-full bg-[#E8651A]" />
              <span className="text-zinc-400">
                Reaches <span className="font-bold text-white">{followerCount}</span> follower{followerCount === 1 ? '' : 's'}
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">Title</label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Race night tonight — gates open at 5pm"
                maxLength={120}
                required
                className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#E8651A]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">Message</label>
              <textarea
                value={message}
                onChange={e => setMessage(e.target.value)}
                placeholder="Details, schedule changes, special announcements..."
                rows={5}
                required
                className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#E8651A] resize-none"
              />
            </div>

            {result?.error && (
              <p className="text-sm text-red-400">{result.error}</p>
            )}
            {result?.ok && (
              <p className="text-sm text-green-400 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
                {result.ok}
              </p>
            )}

            <button
              type="submit"
              disabled={pending || !title.trim() || !message.trim()}
              className="w-full flex items-center justify-center gap-2 rounded-xl font-black text-white py-3 text-sm transition-all hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ background: '#E8651A' }}
            >
              {pending ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4} />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Sending…
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                  </svg>
                  Send Announcement
                </>
              )}
            </button>
          </form>
        </div>

        {followerCount === 0 && (
          <div className="mt-4 bg-zinc-900/30 border border-white/[0.04] rounded-2xl p-4 text-center">
            <p className="text-xs text-zinc-600">
              No followers yet. Announcements will be visible here once fans follow your track page.
            </p>
          </div>
        )}
      </div>

      {/* History panel */}
      <div className="lg:col-span-3">
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-white/[0.06]">
            <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Recent Announcements</h2>
          </div>
          {announcements.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-zinc-600 text-sm">No announcements sent yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.04]">
              {announcements.map(ann => {
                const d = new Date(ann.created_at)
                const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                const timeStr = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
                return (
                  <div key={ann.id} className="px-6 py-4">
                    <div className="flex items-start justify-between gap-3 mb-1.5">
                      <p className="text-sm font-bold text-white">{ann.title}</p>
                      <p className="text-[10px] text-zinc-600 flex-shrink-0">{dateStr} · {timeStr}</p>
                    </div>
                    <p className="text-sm text-zinc-400 leading-relaxed">{ann.message}</p>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
