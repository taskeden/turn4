import { createAdminClient } from '@/lib/supabase/server'
import Link from 'next/link'

export default async function AdminSettingsPage() {
  const admin = createAdminClient()

  const { data: adminProfiles } = await admin
    .from('profiles')
    .select('id, full_name, email, created_at')
    .eq('role', 'admin')
    .order('created_at')

  const admins = adminProfiles ?? []

  return (
    <div className="p-8 max-w-4xl space-y-8">
      {/* Header */}
      <div>
        <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
        <h1 className="text-3xl font-black text-white tracking-tight">Platform Settings</h1>
        <p className="text-zinc-500 text-sm mt-1">Global configuration for the Turn4 network.</p>
      </div>

      {/* Admin accounts */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-zinc-800">
          <h3 className="text-sm font-bold text-white">Platform Admins</h3>
          <p className="text-xs text-zinc-500 mt-1">
            Accounts with full platform access. Role = <code className="text-zinc-400 bg-zinc-800 px-1 py-0.5 rounded text-[11px]">admin</code> in the profiles table.
          </p>
        </div>
        <div className="divide-y divide-zinc-800/60">
          {admins.length === 0 ? (
            <p className="px-6 py-6 text-sm text-zinc-600">No admin accounts found.</p>
          ) : (
            admins.map((a) => (
              <div key={a.id} className="px-6 py-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-white">{a.full_name ?? 'Unnamed'}</p>
                  <p className="text-xs text-zinc-500 font-mono">{a.email}</p>
                </div>
                <span className="text-[10px] font-black tracking-wider uppercase text-red-400 bg-red-400/10 border border-red-400/20 px-2 py-0.5 rounded">
                  Admin
                </span>
              </div>
            ))
          )}
        </div>
        <div className="px-6 py-4 border-t border-zinc-800 bg-zinc-950/40">
          <p className="text-xs text-zinc-600">
            To promote a user to admin, run:
            <code className="ml-2 text-zinc-400 bg-zinc-800 px-2 py-0.5 rounded text-[11px] font-mono">
              UPDATE profiles SET role = &apos;admin&apos; WHERE email = &apos;user@example.com&apos;;
            </code>
          </p>
        </div>
      </div>

      {/* Account guidance */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-3">
        <h3 className="text-sm font-bold text-white">Admin Account Separation</h3>
        <p className="text-sm text-zinc-400">
          Your admin account is for platform management only — it has no track dashboard and doesn&apos;t appear in driver standings.
        </p>
        <p className="text-sm text-zinc-400">
          To experience Turn4 as a driver or track owner, create a separate account at{' '}
          <Link href="/onboarding" className="text-[#22C55E] hover:underline">/onboarding</Link> (track owner)
          {' '}or{' '}
          <Link href="/drivers/join" className="text-[#22C55E] hover:underline">/drivers/join</Link> (driver).
        </p>
        <div className="mt-2 p-3 bg-zinc-950 border border-zinc-800 rounded-lg">
          <p className="text-xs text-zinc-500 font-mono">
            Platform admin: n.mckim11@gmail.com → /admin<br />
            Track admin: separate email → /dashboard<br />
            Driver: separate email → /my-profile
          </p>
        </div>
      </div>

      {/* Feature flags placeholder */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-zinc-800 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Feature Flags</h3>
            <p className="text-xs text-zinc-500 mt-1">Platform-wide feature toggles.</p>
          </div>
          <span className="text-[10px] font-black tracking-wider uppercase text-amber-400 bg-amber-400/10 border border-amber-400/20 px-2 py-0.5 rounded">
            Coming Soon
          </span>
        </div>
        <div className="divide-y divide-zinc-800/60">
          {[
            { label: 'Live Scoring', desc: 'Real-time race night updates on public pages' },
            { label: 'Driver Profiles', desc: 'Public driver profile pages at /drivers/[id]' },
            { label: 'Public Points Standings', desc: 'Season standings visible without login' },
          ].map((flag) => (
            <div key={flag.label} className="px-6 py-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-white">{flag.label}</p>
                <p className="text-xs text-zinc-600 mt-0.5">{flag.desc}</p>
              </div>
              <div className="w-10 h-5 rounded-full bg-[#22C55E]/20 border border-[#22C55E]/30 opacity-50 cursor-not-allowed" />
            </div>
          ))}
        </div>
      </div>

      {/* Danger zone */}
      <div className="bg-zinc-900 border border-red-900/30 rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-red-900/30">
          <h3 className="text-sm font-bold text-red-400">Danger Zone</h3>
          <p className="text-xs text-zinc-500 mt-1">Irreversible and destructive actions.</p>
        </div>
        <div className="p-6 space-y-3">
          <div className="flex items-center justify-between py-3 border-b border-zinc-800/60">
            <div>
              <p className="text-sm font-semibold text-white">Purge inactive tenants</p>
              <p className="text-xs text-zinc-500 mt-0.5">Remove all tenants inactive for more than 12 months</p>
            </div>
            <button disabled className="px-4 py-2 text-xs font-bold text-red-400 bg-red-400/10 border border-red-400/20 rounded-lg opacity-50 cursor-not-allowed">
              Coming soon
            </button>
          </div>
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="text-sm font-semibold text-white">Export full data dump</p>
              <p className="text-xs text-zinc-500 mt-0.5">Download a complete JSON export of all platform data</p>
            </div>
            <button disabled className="px-4 py-2 text-xs font-bold text-zinc-400 bg-zinc-800 border border-zinc-700 rounded-lg opacity-50 cursor-not-allowed">
              Coming soon
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
