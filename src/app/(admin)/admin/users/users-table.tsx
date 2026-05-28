'use client'

import { useState } from 'react'
import { changeUserRole, resetUserPassword, deleteUser } from '@/app/actions/admin'

export interface UserRow {
  id: string
  fullName: string | null
  email: string | null
  role: string
  trackName: string | null
  trackSlug: string | null
  createdAt: string
}

const ROLES = ['super_admin', 'track_admin', 'staff', 'driver', 'fan'] as const

const ROLE_STYLES: Record<string, string> = {
  super_admin: 'text-red-400 bg-red-400/10 border-red-400/20',
  track_admin: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  staff: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
  driver: 'text-purple-400 bg-purple-400/10 border-purple-400/20',
  fan: 'text-zinc-400 bg-zinc-800 border-zinc-700',
}

const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Admin',
  track_admin: 'Track Admin',
  staff: 'Staff',
  driver: 'Driver',
  fan: 'Fan',
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  )
}

// ── Modal types ───────────────────────────────────────────────────────────────

type ActiveModal =
  | { type: 'delete'; user: UserRow }
  | { type: 'role'; user: UserRow; newRole: string }
  | { type: 'reset'; link: string; email: string }

// ── UserActions (per-row action menu) ────────────────────────────────────────

function UserActions({
  user,
  currentUserId,
  onDeleteRequest,
  onRoleChangeRequest,
  onResetRequest,
}: {
  user: UserRow
  currentUserId: string
  onDeleteRequest: (user: UserRow) => void
  onRoleChangeRequest: (user: UserRow, newRole: string) => void
  onResetRequest: (user: UserRow) => void
}) {
  const [open, setOpen] = useState(false)
  const isSelf = user.id === currentUserId
  const isProtected = user.email === 'n.mckim11@gmail.com'
  const cantModify = isSelf || isProtected

  return (
    <div className="relative flex items-center gap-2">
      <button
        onClick={() => setOpen(!open)}
        className="text-xs text-zinc-500 hover:text-white transition-colors px-2 py-1 rounded hover:bg-zinc-800"
        title="Actions"
      >
        •••
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-6 z-20 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl shadow-black/50 min-w-[210px] overflow-hidden">
            {/* Change Role */}
            <div className="px-3 py-2 border-b border-zinc-800">
              <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider mb-2">Change Role</p>
              <div className="space-y-0.5">
                {ROLES.map((r) => (
                  <button
                    key={r}
                    onClick={() => {
                      if (r === user.role || cantModify) return
                      setOpen(false)
                      onRoleChangeRequest(user, r)
                    }}
                    disabled={cantModify && r !== user.role}
                    className={`w-full text-left text-xs px-2 py-1.5 rounded transition-colors ${
                      user.role === r
                        ? 'text-[#E8651A] bg-[#E8651A]/10 cursor-default'
                        : cantModify
                        ? 'text-zinc-700 cursor-not-allowed'
                        : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
                    }`}
                  >
                    {ROLE_LABELS[r]}{user.role === r && ' ✓'}
                  </button>
                ))}
              </div>
              {cantModify && (
                <p className="text-[10px] text-zinc-700 mt-1 px-2">
                  {isSelf ? 'Cannot change your own role.' : 'Protected account.'}
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="px-3 py-2 space-y-0.5">
              {user.email && (
                <button
                  onClick={() => { setOpen(false); onResetRequest(user) }}
                  className="w-full text-left text-xs text-zinc-400 hover:text-white px-2 py-1.5 rounded hover:bg-zinc-800 transition-colors"
                >
                  Send Password Reset
                </button>
              )}
              <button
                onClick={() => { setOpen(false); onDeleteRequest(user) }}
                disabled={cantModify}
                className={`w-full text-left text-xs px-2 py-1.5 rounded transition-colors ${
                  cantModify
                    ? 'text-zinc-700 cursor-not-allowed'
                    : 'text-red-500 hover:text-red-300 hover:bg-red-500/10'
                }`}
              >
                {isProtected ? 'Protected — Cannot Delete' : isSelf ? 'Cannot Delete Yourself' : 'Delete User'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

// ── Main table ────────────────────────────────────────────────────────────────

export function UsersTable({
  users: initialUsers,
  roleCounts,
  currentUserId,
  currentUserEmail,
}: {
  users: UserRow[]
  roleCounts: Record<string, number>
  currentUserId: string
  currentUserEmail: string
}) {
  const [list, setList] = useState<UserRow[]>(initialUsers)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<string>('all')
  const [modal, setModal] = useState<ActiveModal | null>(null)
  const [confirmText, setConfirmText] = useState('')
  const [actionPending, setActionPending] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(null), 3500)
  }

  function openModal(m: ActiveModal) {
    setModal(m)
    setConfirmText('')
    setActionError(null)
  }

  function closeModal() {
    if (actionPending) return
    setModal(null)
    setConfirmText('')
    setActionError(null)
  }

  async function handleDeleteConfirm() {
    if (modal?.type !== 'delete' || confirmText !== modal.user.email || actionPending) return
    setActionPending(true)
    setActionError(null)
    const user = modal.user
    const res = await deleteUser(user.id)
    setActionPending(false)
    if (res?.error) { setActionError(res.error); return }
    setModal(null)
    setList(prev => prev.filter(u => u.id !== user.id))
    showToast(`${user.email ?? 'User'} deleted`)
  }

  async function handleRoleConfirm() {
    if (modal?.type !== 'role' || actionPending) return
    setActionPending(true)
    setActionError(null)
    const { user, newRole } = modal
    const res = await changeUserRole(user.id, newRole)
    setActionPending(false)
    if (res?.error) { setActionError(res.error); return }
    setModal(null)
    setList(prev => prev.map(u => u.id === user.id ? { ...u, role: newRole } : u))
    showToast(`${user.email ?? 'User'} role changed to ${ROLE_LABELS[newRole] ?? newRole}`)
  }

  async function handleResetRequest(user: UserRow) {
    if (!user.email) return
    setActionPending(true)
    const res = await resetUserPassword(user.email)
    setActionPending(false)
    if (res?.error) { showToast(`Error: ${res.error}`); return }
    if (res.link) {
      openModal({ type: 'reset', link: res.link, email: user.email })
    }
  }

  const filtered = list.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false
    if (!search) return true
    const q = search.toLowerCase()
    return (
      (u.fullName ?? '').toLowerCase().includes(q) ||
      (u.email ?? '').toLowerCase().includes(q) ||
      (u.trackName ?? '').toLowerCase().includes(q)
    )
  })

  const roleKeys = Object.keys(ROLE_LABELS)
  const liveCounts: Record<string, number> = {}
  for (const u of list) liveCounts[u.role] = (liveCounts[u.role] ?? 0) + 1

  return (
    <>
      <div className="space-y-6 max-w-7xl">
        <div>
          <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
          <h1 className="text-3xl font-black text-white tracking-tight">Users &amp; Access</h1>
          <p className="text-zinc-500 text-sm mt-1">{list.length.toLocaleString()} total accounts across all roles</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          {roleKeys.map((role) => (
            <button
              key={role}
              onClick={() => setRoleFilter(roleFilter === role ? 'all' : role)}
              className={`bg-zinc-900 border rounded-xl p-4 text-left transition-all ${
                roleFilter === role ? 'border-[#E8651A]/40 bg-[#E8651A]/5' : 'border-zinc-800 hover:border-zinc-700'
              }`}
            >
              <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-1.5">{ROLE_LABELS[role]}</p>
              <p className="text-2xl font-black text-white tabular-nums">{liveCounts[role] ?? 0}</p>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by name, email, or track..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-lg text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors"
            />
          </div>
          {roleFilter !== 'all' && (
            <button onClick={() => setRoleFilter('all')} className="text-xs text-zinc-400 hover:text-white transition-colors">
              Clear ×
            </button>
          )}
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          {filtered.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-zinc-500 text-sm">No users found</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-800">
                  <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Name</th>
                  <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Email</th>
                  <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Role</th>
                  <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Track</th>
                  <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Joined</th>
                  <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {filtered.map((user) => (
                  <tr key={user.id} className="hover:bg-zinc-800/30 transition-colors">
                    <td className="px-6 py-3.5">
                      <p className="text-sm font-semibold text-white">
                        {user.fullName ?? '—'}
                        {user.id === currentUserId && (
                          <span className="ml-2 text-[10px] font-bold text-zinc-600 uppercase tracking-wide">(you)</span>
                        )}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-xs text-zinc-400 font-mono">{user.email ?? '—'}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex text-[10px] font-black tracking-wider uppercase px-2 py-0.5 rounded border ${ROLE_STYLES[user.role] ?? ROLE_STYLES.fan}`}>
                        {ROLE_LABELS[user.role] ?? user.role}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      {user.trackSlug ? (
                        <a href={`/${user.trackSlug}`} className="text-sm text-zinc-400 hover:text-white transition-colors">
                          {user.trackName}
                        </a>
                      ) : (
                        <span className="text-sm text-zinc-700">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <span className="text-xs text-zinc-500">{formatDate(user.createdAt)}</span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <UserActions
                        user={user}
                        currentUserId={currentUserId}
                        onDeleteRequest={(u) => openModal({ type: 'delete', user: u })}
                        onRoleChangeRequest={(u, r) => openModal({ type: 'role', user: u, newRole: r })}
                        onResetRequest={handleResetRequest}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {filtered.length > 0 && (
          <p className="text-xs text-zinc-600">
            Showing {filtered.length} of {list.length} users
            {search && ` matching "${search}"`}
            {roleFilter !== 'all' && ` · ${ROLE_LABELS[roleFilter] ?? roleFilter} only`}
          </p>
        )}
      </div>

      {/* ── Delete user modal ── */}
      {modal?.type === 'delete' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-md shadow-2xl">
            <div className="p-6">
              <h2 className="text-base font-black text-white mb-1">Delete User</h2>
              <p className="text-sm text-zinc-300 mb-3">
                Are you sure you want to delete <span className="font-bold text-white">{modal.user.email}</span>?
                This will permanently delete their account and profile.
              </p>
              {modal.user.role === 'track_admin' && (
                <p className="text-xs text-amber-400 bg-amber-900/20 border border-amber-900/40 rounded-lg px-3 py-2 mb-3">
                  This user is a track admin. Their track will remain but lose its admin.
                </p>
              )}
              <p className="text-xs text-red-400 font-semibold mb-4">This cannot be undone.</p>
              <div className="mb-4">
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wide">
                  Type their email to confirm
                </label>
                <input
                  type="text"
                  value={confirmText}
                  onChange={e => setConfirmText(e.target.value)}
                  placeholder={modal.user.email ?? ''}
                  disabled={actionPending}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-red-500/50 disabled:opacity-50"
                  autoFocus
                />
              </div>
              {actionError && (
                <p className="text-xs text-red-400 bg-red-900/20 border border-red-900/40 rounded-lg px-3 py-2 mb-4">{actionError}</p>
              )}
            </div>
            <div className="flex gap-3 px-6 pb-6">
              <button onClick={closeModal} disabled={actionPending} className="flex-1 py-2.5 text-sm font-semibold text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors disabled:opacity-50">
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={confirmText !== modal.user.email || actionPending}
                className="flex-1 py-2.5 text-sm font-black text-white bg-red-600 hover:bg-red-500 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {actionPending ? 'Deleting…' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Role change confirmation modal ── */}
      {modal?.type === 'role' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-sm shadow-2xl p-6">
            <h2 className="text-base font-black text-white mb-2">Change Role</h2>
            <p className="text-sm text-zinc-300 mb-1">
              Change <span className="font-bold text-white">{modal.user.email}</span> from
            </p>
            <div className="flex items-center gap-2 mb-4">
              <span className={`text-[10px] font-black tracking-wider uppercase px-2 py-0.5 rounded border ${ROLE_STYLES[modal.user.role] ?? ROLE_STYLES.fan}`}>
                {ROLE_LABELS[modal.user.role] ?? modal.user.role}
              </span>
              <span className="text-zinc-600 text-sm">→</span>
              <span className={`text-[10px] font-black tracking-wider uppercase px-2 py-0.5 rounded border ${ROLE_STYLES[modal.newRole] ?? ROLE_STYLES.fan}`}>
                {ROLE_LABELS[modal.newRole] ?? modal.newRole}
              </span>
            </div>
            {actionError && (
              <p className="text-xs text-red-400 bg-red-900/20 border border-red-900/40 rounded-lg px-3 py-2 mb-4">{actionError}</p>
            )}
            <div className="flex gap-3">
              <button onClick={closeModal} disabled={actionPending} className="flex-1 py-2.5 text-sm font-semibold text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors disabled:opacity-50">
                Cancel
              </button>
              <button
                onClick={handleRoleConfirm}
                disabled={actionPending}
                className="flex-1 py-2.5 text-sm font-black text-white bg-[#E8651A] hover:brightness-110 rounded-lg transition-all disabled:opacity-50"
              >
                {actionPending ? 'Changing…' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Reset link modal ── */}
      {modal?.type === 'reset' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-md shadow-2xl p-6">
            <h2 className="text-base font-black text-white mb-1">Password Reset Link</h2>
            <p className="text-xs text-zinc-500 mb-4">Generated for <span className="text-zinc-300">{modal.email}</span>. Copy and send this link manually.</p>
            <div className="bg-zinc-800 border border-zinc-700 rounded-lg p-3 mb-4">
              <p className="text-xs text-zinc-300 font-mono break-all select-all">{modal.link}</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => { navigator.clipboard.writeText(modal.link); showToast('Link copied to clipboard') }}
                className="flex-1 py-2.5 text-sm font-semibold text-white bg-zinc-700 hover:bg-zinc-600 rounded-lg transition-colors"
              >
                Copy Link
              </button>
              <button
                onClick={closeModal}
                className="flex-1 py-2.5 text-sm font-semibold text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-zinc-800 border border-zinc-700 text-white text-sm font-semibold px-5 py-3 rounded-xl shadow-2xl">
          {toast}
        </div>
      )}
    </>
  )
}
