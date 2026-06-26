'use client'

import { useState, useTransition } from 'react'
import { addTrackMember, removeTrackMember } from '@/app/actions/admin-privileged'
import type { MemberRow } from './page'

const ROLE_OPTIONS: { value: 'track_admin' | 'staff'; label: string }[] = [
  { value: 'track_admin', label: 'Track Admin' },
  { value: 'staff', label: 'Staff' },
]

const ROLE_STYLES: Record<string, string> = {
  track_admin: 'text-[#ff5a1f] bg-[#ff5a1f]/10 border-[#ff5a1f]/20',
  staff: 'text-zinc-400 bg-zinc-800 border-zinc-700',
}

export function TrackMembersSection({
  tenantId,
  members: initialMembers,
}: {
  tenantId: string
  members: MemberRow[]
}) {
  const [members, setMembers] = useState(initialMembers)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<'track_admin' | 'staff'>('track_admin')
  const [addError, setAddError] = useState<string | null>(null)
  const [addSuccess, setAddSuccess] = useState(false)
  const [isAdding, startAddTransition] = useTransition()

  const handleAdd = () => {
    if (!email.trim()) return
    setAddError(null)
    setAddSuccess(false)
    startAddTransition(async () => {
      // We need to look up profile by email via an API call.
      // We'll call our lookup helper action.
      const res = await lookupProfileByEmail(email.trim())
      if (res.error || !res.profileId) {
        setAddError(res.error ?? 'User not found with that email')
        return
      }
      const result = await addTrackMember(tenantId, res.profileId, role)
      if (result.error) {
        setAddError(result.error)
      } else {
        setAddSuccess(true)
        setEmail('')
        setMembers(prev => {
          const existing = prev.find(m => m.profile_id === res.profileId)
          if (existing) return prev.map(m => m.profile_id === res.profileId ? { ...m, role } : m)
          return [...prev, {
            profile_id: res.profileId!,
            role,
            status: 'active',
            email: email.trim(),
            name: '',
          }]
        })
      }
    })
  }

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-zinc-800">
        <h2 className="text-sm font-bold text-white">Track Members ({members.length})</h2>
        <p className="text-xs text-zinc-500 mt-0.5">Users who can access this track's dashboard</p>
      </div>

      {/* Members list */}
      {members.length > 0 ? (
        <div className="divide-y divide-zinc-800/60">
          {members.map(member => (
            <MemberRow
              key={member.profile_id}
              member={member}
              tenantId={tenantId}
              onRemoved={() => setMembers(prev => prev.filter(m => m.profile_id !== member.profile_id))}
            />
          ))}
        </div>
      ) : (
        <div className="px-6 py-6 text-center">
          <p className="text-zinc-600 text-sm">No members yet</p>
        </div>
      )}

      {/* Add member form */}
      <div className="px-6 py-4 border-t border-zinc-800 bg-zinc-950">
        <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-3">Add Member by Email</p>
        <div className="flex items-center gap-3">
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="user@example.com"
            className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[#ff5a1f] transition-colors"
          />
          <select
            value={role}
            onChange={e => setRole(e.target.value as 'track_admin' | 'staff')}
            className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#ff5a1f] transition-colors"
          >
            {ROLE_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <button
            onClick={handleAdd}
            disabled={isAdding || !email.trim()}
            className="px-4 py-2 bg-[#ff5a1f] hover:brightness-110 text-black text-sm font-black rounded-lg transition-all disabled:opacity-50 flex-shrink-0"
          >
            {isAdding ? 'Adding…' : 'Add'}
          </button>
        </div>
        {addError && <p className="text-xs text-red-400 mt-2">{addError}</p>}
        {addSuccess && <p className="text-xs text-green-400 mt-2">Member added successfully</p>}
      </div>
    </div>
  )
}

function MemberRow({
  member,
  tenantId,
  onRemoved,
}: {
  member: MemberRow
  tenantId: string
  onRemoved: () => void
}) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const handleRemove = () => {
    setError(null)
    startTransition(async () => {
      const result = await removeTrackMember(tenantId, member.profile_id)
      if (result.error) setError(result.error)
      else onRemoved()
    })
  }

  const roleStyle = ROLE_STYLES[member.role] ?? 'text-zinc-400 bg-zinc-800 border-zinc-700'

  return (
    <div className="flex items-center justify-between px-6 py-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="min-w-0">
          <p className="text-sm text-zinc-300 truncate">{member.name || member.email || member.profile_id.slice(0, 8)}</p>
          {member.email && member.name && (
            <p className="text-xs text-zinc-600 truncate">{member.email}</p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-3 flex-shrink-0">
        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${roleStyle}`}>
          {member.role.replace('_', ' ')}
        </span>
        {error && <span className="text-xs text-red-400">{error}</span>}
        <button
          onClick={handleRemove}
          disabled={isPending}
          className="text-xs font-bold text-red-400 hover:text-red-300 transition-colors disabled:opacity-50"
        >
          {isPending ? '…' : 'Remove'}
        </button>
      </div>
    </div>
  )
}

// ─── Client-side helper to look up profile by email ───────────────────────────
// We call a server action that does the DB lookup
async function lookupProfileByEmail(email: string): Promise<{ profileId?: string; error?: string }> {
  const { lookupProfileId } = await import('@/app/actions/admin-privileged')
  return lookupProfileId(email)
}
