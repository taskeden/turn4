'use client'

import { useState } from 'react'

export interface UserRow {
  id: string
  fullName: string | null
  email: string | null
  role: string
  trackName: string | null
  trackSlug: string | null
  createdAt: string
}

const ROLE_STYLES: Record<string, string> = {
  admin: 'text-red-400 bg-red-400/10 border-red-400/20',
  track_admin: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  staff: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
  driver: 'text-purple-400 bg-purple-400/10 border-purple-400/20',
  fan: 'text-zinc-400 bg-zinc-800 border-zinc-700',
}

const ROLE_LABELS: Record<string, string> = {
  admin: 'Admin',
  track_admin: 'Track Admin',
  staff: 'Staff',
  driver: 'Driver',
  fan: 'Fan',
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  )
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export function UsersTable({ users, roleCounts }: { users: UserRow[]; roleCounts: Record<string, number> }) {
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<string>('all')

  const filtered = users.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false
    if (!search) return true
    const q = search.toLowerCase()
    return (
      (u.fullName ?? '').toLowerCase().includes(q) ||
      (u.email ?? '').toLowerCase().includes(q) ||
      (u.trackName ?? '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Header */}
      <div>
        <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
        <h1 className="text-3xl font-black text-white tracking-tight">Users &amp; Access</h1>
        <p className="text-zinc-500 text-sm mt-1">
          {users.length.toLocaleString()} total accounts across all roles
        </p>
      </div>

      {/* Role stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {(['admin', 'track_admin', 'staff', 'driver', 'fan'] as const).map((role) => (
          <button
            key={role}
            onClick={() => setRoleFilter(roleFilter === role ? 'all' : role)}
            className={`bg-zinc-900 border rounded-xl p-4 text-left transition-all ${
              roleFilter === role
                ? 'border-[#22C55E]/40 bg-[#22C55E]/5'
                : 'border-zinc-800 hover:border-zinc-700'
            }`}
          >
            <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-1.5">{ROLE_LABELS[role]}</p>
            <p className="text-2xl font-black text-white tabular-nums">{roleCounts[role] ?? 0}</p>
          </button>
        ))}
      </div>

      {/* Search & filter row */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-lg text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors"
          />
        </div>
        {roleFilter !== 'all' && (
          <button
            onClick={() => setRoleFilter('all')}
            className="text-xs font-semibold text-zinc-400 hover:text-white transition-colors"
          >
            Clear filter ×
          </button>
        )}
      </div>

      {/* Table */}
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
                <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {filtered.map((user) => (
                <tr key={user.id} className="hover:bg-zinc-800/30 transition-colors">
                  <td className="px-6 py-3.5">
                    <p className="text-sm font-semibold text-white">{user.fullName ?? '—'}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="text-sm text-zinc-400 font-mono text-xs">{user.email ?? '—'}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex text-[10px] font-black tracking-wider uppercase px-2 py-0.5 rounded border ${ROLE_STYLES[user.role] ?? ROLE_STYLES.fan}`}>
                      {ROLE_LABELS[user.role] ?? user.role}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    {user.trackSlug ? (
                      <a
                        href={`/${user.trackSlug}`}
                        className="text-sm text-zinc-400 hover:text-white transition-colors"
                      >
                        {user.trackName}
                      </a>
                    ) : (
                      <span className="text-sm text-zinc-700">—</span>
                    )}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <span className="text-xs text-zinc-500">{formatDate(user.createdAt)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {filtered.length > 0 && (
        <p className="text-xs text-zinc-600">
          Showing {filtered.length} of {users.length} users
          {search && ` matching "${search}"`}
          {roleFilter !== 'all' && ` with role "${ROLE_LABELS[roleFilter]}"`}
        </p>
      )}
    </div>
  )
}
