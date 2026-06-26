import { createAdminClient, createClient } from '@/lib/supabase/server'
import { PromoteSuperAdminForm } from './promote-form'
import { DangerZone } from './danger-zone'

export default async function AdminSettingsPage() {
  const admin = createAdminClient()
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const cutoff = new Date()
  cutoff.setMonth(cutoff.getMonth() - 12)
  const cutoffDate = cutoff.toISOString().slice(0, 10)

  const [superAdminsRes, activeTenantsRes] = await Promise.all([
    admin
      .from('profiles')
      .select('id, first_name, last_name, email, created_at')
      .eq('role', 'super_admin')
      .order('created_at'),
    admin
      .from('tenants')
      .select('id')
      .eq('is_active', true),
  ])

  const admins = superAdminsRes.data ?? []
  const activeTenantIds = (activeTenantsRes.data ?? []).map(t => t.id as string)

  // Count inactive-eligible tenants (no events in 12 months)
  let inactiveCount = 0
  if (activeTenantIds.length > 0) {
    const { data: recentEvents } = await admin
      .from('events')
      .select('tenant_id, event_date')
      .in('tenant_id', activeTenantIds)
      .gte('event_date', cutoffDate)

    const tenantsWithRecentEvents = new Set((recentEvents ?? []).map(e => e.tenant_id as string))
    inactiveCount = activeTenantIds.filter(id => !tenantsWithRecentEvents.has(id)).length
  }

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
                  <p className="text-sm font-semibold text-white">
                    {/* @ts-ignore */}
                    {a.first_name ? `${a.first_name} ${a.last_name ?? ''}`.trim() : a.email}
                  </p>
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

        <div className="px-6 py-5 border-t border-zinc-800 bg-[#111111]/40">
          <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">Promote to Super Admin</p>
          <PromoteSuperAdminForm />
        </div>
      </div>

      {/* Feature flags */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-zinc-800 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Feature Flags</h3>
            <p className="text-xs text-zinc-500 mt-1">Platform-wide features — all enabled by default.</p>
          </div>
          <span className="text-[10px] font-black tracking-wider uppercase text-green-400 bg-green-400/10 border border-green-400/20 px-2 py-0.5 rounded">
            All On
          </span>
        </div>
        <div className="divide-y divide-zinc-800/60">
          {[
            { label: 'Live Scoring', desc: 'Real-time race night updates on public pages', on: true },
            { label: 'Driver Profiles', desc: 'Public driver profile pages at /driver/[id]', on: true },
            { label: 'Public Points Standings', desc: 'Season standings visible without login', on: true },
            { label: 'Financial Tracking', desc: 'Per-race payout recording and reports', on: true },
          ].map((flag) => (
            <div key={flag.label} className="px-6 py-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-white">{flag.label}</p>
                <p className="text-xs text-zinc-600 mt-0.5">{flag.desc}</p>
              </div>
              <div className={`w-10 h-5 rounded-full flex items-center px-0.5 transition-colors ${flag.on ? 'bg-[#ff5a1f]' : 'bg-zinc-700'}`}>
                <div className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${flag.on ? 'translate-x-5' : 'translate-x-0'}`} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Danger zone */}
      <DangerZone inactiveCount={inactiveCount} />
    </div>
  )
}
