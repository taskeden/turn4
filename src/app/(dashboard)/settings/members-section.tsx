'use client'

import { useState, useTransition } from 'react'
import { addTrackMember, removeTrackMember, type TrackMember } from '@/app/actions/settings'

interface Props {
  initialMembers: TrackMember[]
  currentUserId: string
}

const ROLE_LABELS: Record<string, string> = {
  track_admin: 'Admin',
  scorer: 'Scorer',
  tech: 'Tech Inspector',
}

export function MembersSection({ initialMembers, currentUserId }: Props) {
  const [members, setMembers] = useState(initialMembers)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('track_admin')
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) return
    setError(null)
    setSuccess(null)
    startTransition(async () => {
      const res = await addTrackMember(email.trim(), role)
      if (res.error) {
        setError(res.error)
      } else {
        setSuccess(`${email.trim()} added to your team.`)
        setEmail('')
      }
    })
  }

  function handleRemove(profileId: string) {
    startTransition(async () => {
      const res = await removeTrackMember(profileId)
      if (!res.error) {
        setMembers(prev => prev.filter(m => m.profileId !== profileId))
      }
    })
  }

  return (
    <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-6 space-y-5">
      <div>
        <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Team Members</h2>
        <p className="text-xs text-zinc-600 mt-1">People who can access this track&apos;s dashboard.</p>
      </div>

      {/* Current members */}
      {members.length > 0 && (
        <div className="space-y-2">
          {members.map(member => {
            const isSelf = member.profileId === currentUserId
            const initials = `${member.firstName?.[0] ?? ''}${member.lastName?.[0] ?? ''}`.toUpperCase() || member.email[0].toUpperCase()
            return (
              <div key={member.profileId} className="flex items-center gap-3 bg-zinc-800/50 rounded-xl px-4 py-3">
                <div className="w-8 h-8 rounded-full bg-zinc-700 flex items-center justify-center flex-shrink-0">
                  <span className="text-xs font-black text-white">{initials}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white truncate">
                    {member.firstName || member.lastName
                      ? `${member.firstName} ${member.lastName}`.trim()
                      : member.email}
                  </p>
                  <p className="text-xs text-zinc-500 truncate">{member.email}</p>
                </div>
                <span className="text-[10px] font-bold text-zinc-400 bg-zinc-700/60 px-2 py-0.5 rounded-full flex-shrink-0">
                  {ROLE_LABELS[member.role] ?? member.role}
                </span>
                {!isSelf && (
                  <button
                    onClick={() => handleRemove(member.profileId)}
                    disabled={pending}
                    className="text-zinc-600 hover:text-red-400 transition-colors ml-1 flex-shrink-0"
                    title="Remove member"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Add member */}
      <form onSubmit={handleAdd} className="space-y-3">
        <div className="flex gap-2">
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="teammate@example.com"
            required
            className="flex-1 rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#ff5a1f]"
          />
          <select
            value={role}
            onChange={e => setRole(e.target.value)}
            className="rounded-xl bg-zinc-800 border border-zinc-700 px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#ff5a1f]"
          >
            <option value="track_admin">Admin</option>
            <option value="scorer">Scorer</option>
            <option value="tech">Tech Inspector</option>
          </select>
          <button
            type="submit"
            disabled={pending || !email.trim()}
            className="rounded-xl font-bold text-white px-4 py-2.5 text-sm transition-all hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
            style={{ background: '#ff5a1f' }}
          >
            {pending ? '…' : 'Add'}
          </button>
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        {success && <p className="text-sm text-green-400">{success}</p>}
        <p className="text-[10px] text-zinc-600">The person must already have a Turn4 account. They&apos;ll have access the next time they log in.</p>
      </form>
    </div>
  )
}
