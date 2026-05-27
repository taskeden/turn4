'use client'

import { useTransition, useState } from 'react'
import { saveAnnouncement } from '@/app/actions/admin'

const AUDIENCE_OPTIONS = [
  { value: 'all', label: 'All Users' },
  { value: 'track_admins', label: 'All Track Admins' },
  { value: 'drivers', label: 'All Drivers' },
] as const

type AudienceValue = (typeof AUDIENCE_OPTIONS)[number]['value']

const AUDIENCE_LABEL: Record<AudienceValue, string> = {
  all: 'All Users',
  track_admins: 'All Track Admins',
  drivers: 'All Drivers',
}

export function AnnouncementForm({ userId }: { userId: string }) {
  const [isPending, startTransition] = useTransition()
  const [title, setTitle] = useState('')
  const [audience, setAudience] = useState<AudienceValue>('all')
  const [message, setMessage] = useState('')
  const [successAudience, setSuccessAudience] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSuccessAudience(null)
    setError(null)

    const sentTitle = title.trim()
    const sentMessage = message.trim()
    const sentAudience = audience

    if (!sentTitle || !sentMessage) {
      setError('Title and message are required.')
      return
    }

    startTransition(async () => {
      const result = await saveAnnouncement(sentTitle, sentMessage, sentAudience, userId)
      if (result.error) {
        setError(result.error)
      } else {
        setSuccessAudience(AUDIENCE_LABEL[sentAudience])
        setTitle('')
        setMessage('')
        setAudience('all')
      }
    })
  }

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
      <div className="px-6 py-5 border-b border-zinc-800">
        <h2 className="text-sm font-bold text-white">Compose Announcement</h2>
        <p className="text-xs text-zinc-500 mt-1">Broadcast a message to your network.</p>
      </div>
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        {/* Title */}
        <div>
          <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1.5">
            Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Season finale schedule update"
            disabled={isPending}
            className="w-full px-3 py-2.5 bg-[#111111] border border-zinc-700 rounded-lg text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-500 transition-colors disabled:opacity-50"
          />
        </div>

        {/* Audience */}
        <div>
          <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1.5">
            Audience
          </label>
          <select
            value={audience}
            onChange={(e) => setAudience(e.target.value as AudienceValue)}
            disabled={isPending}
            className="w-full px-3 py-2.5 bg-[#111111] border border-zinc-700 rounded-lg text-sm text-white focus:outline-none focus:border-zinc-500 transition-colors disabled:opacity-50"
          >
            {AUDIENCE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Message */}
        <div>
          <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1.5">
            Message
          </label>
          <textarea
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your announcement here..."
            disabled={isPending}
            className="w-full px-3 py-2.5 bg-[#111111] border border-zinc-700 rounded-lg text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-500 transition-colors disabled:opacity-50 resize-none"
          />
        </div>

        {/* Error */}
        {error && (
          <p className="text-sm text-red-400 bg-red-400/10 border border-red-400/20 rounded-lg px-4 py-2.5">
            {error}
          </p>
        )}

        {/* Success */}
        {successAudience && (
          <p className="text-sm text-green-400 bg-green-400/10 border border-green-400/20 rounded-lg px-4 py-2.5">
            Announcement sent to {successAudience}!
          </p>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={isPending}
          className="px-5 py-2.5 bg-green-500 hover:bg-green-400 disabled:bg-green-500/50 text-black font-bold text-sm rounded-lg transition-colors disabled:cursor-not-allowed"
        >
          {isPending ? 'Sending...' : 'Send Announcement'}
        </button>
      </form>
    </div>
  )
}
