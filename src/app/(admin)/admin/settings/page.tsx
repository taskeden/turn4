import { createAdminClient, createClient } from '@/lib/supabase/server'
import { PromoteSuperAdminForm } from './promote-form'

export default async function AdminSettingsPage() {
  const admin = createAdminClient()
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: superAdmins } = await admin
    .from('profiles')
    .select('id, full_name, email, created_at')
    .eq('role', 'super_admin')
    .order('created_at')

  const admins = superAdmins ?? []

  return (
    <div className="p-8 max-w-4xl space-y-8">
      <div>
        <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
        <h1 className="text-3xl font-black text-white tracking-tight">Platform Settings</h1>
        <p className="text-zinc-500 text-sm mt-1">Global configuration for the Turn4 network.</p>
      </div>

      {/* Super admins */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-zinc-800">
          <h3 className="text-sm font-bold text-white">Super Admins</h3>
          <p className="text-xs text-zinc-500 mt-1">
            Accounts with full platform access to <code className="text-zinc-400 bg-zinc-800 px-1 py-0.5 rounded text-[11px]">/admin</code>.
          </p>
        </div>
        <div className="divide-y divide-zinc-800/60">
          {admins.length === 0 ? (
            <p className="px-6 py-6 text-sm text-zinc-600">No super_admin accounts found.</p>
          ) : (
            admins.map((a) => (
              <div key={a.id} className="px-6 py-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-white">{a.full_name ?? 'Unnamed'}</p>
                  <p className="text-xs text-zinc-500 font-mono">{a.email}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-black tracking-wider uppercase text-red-400 bg-red-400/10 border border-red-400/20 px-2 py-0.5 rounded">
                    Super Admin
                  </span>
                  {a.id === user?.id && (
                    <span className="text-[10px] text-zinc-600">(you)</span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Add super admin */}
        <div className="px-6 py-5 border-t border-zinc-800 bg-[#111111]/40">
          <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">Promote to Super Admin</p>
          <PromoteSuperAdminForm />
        </div>
      </div>

      {/* Feature flags placeholder */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-zinc-800 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Feature Flags</h3>
            <p className="text-xs text-zinc-500 mt-1">Platform-wide feature toggles per plan tier.</p>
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
            { label: 'Financial Tracking', desc: 'Per-race payout recording and reports' },
          ].map((flag) => (
            <div key={flag.label} className="px-6 py-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-white">{flag.label}</p>
                <p className="text-xs text-zinc-600 mt-0.5">{flag.desc}</p>
              </div>
              <div className="w-10 h-5 rounded-full bg-zinc-800 border border-zinc-700 opacity-50 cursor-not-allowed" />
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
        <div className="p-6 space-y-4">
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
