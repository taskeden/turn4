import Link from 'next/link'

function PlaceholderCard({ label, sub }: { label: string; sub: string }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
      <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-2">{label}</p>
      <div className="h-8 w-20 bg-zinc-800 rounded animate-pulse mb-1" />
      <p className="text-xs text-zinc-700">{sub}</p>
    </div>
  )
}

function PlaceholderTableRow() {
  return (
    <tr className="border-b border-zinc-800/60">
      <td className="px-6 py-4"><div className="h-4 bg-zinc-800 rounded w-32 animate-pulse" /></td>
      <td className="px-4 py-4"><div className="h-4 bg-zinc-800 rounded w-48 animate-pulse" /></td>
      <td className="px-4 py-4"><div className="h-4 bg-zinc-800 rounded w-20 animate-pulse" /></td>
      <td className="px-4 py-4"><div className="h-4 bg-zinc-800 rounded w-24 animate-pulse" /></td>
      <td className="px-6 py-4"><div className="h-4 bg-zinc-800 rounded w-16 animate-pulse ml-auto" /></td>
    </tr>
  )
}

export default function AdminUsersPage() {
  return (
    <div className="p-8 max-w-7xl space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
          <h1 className="text-3xl font-black text-white tracking-tight">Users &amp; Access</h1>
          <p className="text-zinc-500 text-sm mt-1">Manage platform users, roles, and permissions across all tracks.</p>
        </div>
        <span className="mt-1 flex-shrink-0 text-[10px] font-black tracking-[0.14em] uppercase text-amber-400 bg-amber-400/10 border border-amber-400/20 px-2.5 py-1 rounded-lg">
          In Development
        </span>
      </div>

      {/* Placeholder stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <PlaceholderCard label="Total Users" sub="across all roles" />
        <PlaceholderCard label="Track Admins" sub="managing their tracks" />
        <PlaceholderCard label="Staff Members" sub="active staff accounts" />
        <PlaceholderCard label="Pending Invites" sub="awaiting acceptance" />
      </div>

      {/* Planned features */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-bold text-white">What will be here</h2>
        <ul className="space-y-2.5 text-sm text-zinc-500">
          <li className="flex items-start gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-zinc-600 mt-1.5 flex-shrink-0" />
            Browse and search all user accounts (admins, track admins, staff, drivers, fans)
          </li>
          <li className="flex items-start gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-zinc-600 mt-1.5 flex-shrink-0" />
            Promote/demote roles and revoke access from the platform level
          </li>
          <li className="flex items-start gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-zinc-600 mt-1.5 flex-shrink-0" />
            Send platform-level invites for new track admin accounts
          </li>
          <li className="flex items-start gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-zinc-600 mt-1.5 flex-shrink-0" />
            Audit log: login history, role changes, data mutations
          </li>
        </ul>
      </div>

      {/* Placeholder table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center gap-3">
          <div className="h-3 w-32 bg-zinc-800 rounded animate-pulse" />
          <div className="ml-auto h-3 w-20 bg-zinc-800 rounded animate-pulse" />
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-zinc-800">
              <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Name</th>
              <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Email</th>
              <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Role</th>
              <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Track</th>
              <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 6 }).map((_, i) => (
              <PlaceholderTableRow key={i} />
            ))}
          </tbody>
        </table>
        <div className="px-6 py-4 border-t border-zinc-800 text-center">
          <p className="text-xs text-zinc-600 italic">User management coming soon</p>
        </div>
      </div>

      <Link
        href="/admin"
        className="inline-flex items-center gap-2 text-sm text-zinc-500 hover:text-white transition-colors"
      >
        ← Back to Overview
      </Link>
    </div>
  )
}
