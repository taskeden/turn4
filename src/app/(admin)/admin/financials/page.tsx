import { createAdminClient } from '@/lib/supabase/server'

const PLAN_PRICING: Record<string, number> = {
  free: 0,
  starter: 99,
  pro: 249,
  elite: 499,
}

const PLAN_STYLES: Record<string, string> = {
  free: 'text-zinc-400 bg-zinc-800 border-zinc-700',
  starter: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  pro: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
  elite: 'text-purple-400 bg-purple-400/10 border-purple-400/20',
}

export default async function AdminFinancialsPage() {
  const admin = createAdminClient()

  const { data: tenants } = await admin
    .from('tenants')
    .select('id, name, slug, plan, is_active, created_at, primary_color')
    .order('plan', { ascending: false })

  const rows = (tenants ?? []) as {
    id: string; name: string; slug: string
    plan: string | null; is_active: boolean; created_at: string
    primary_color: string | null
  }[]

  const activePaid = rows.filter((t) => t.is_active && t.plan && t.plan !== 'free')
  const mrr = activePaid.reduce((sum, t) => sum + (PLAN_PRICING[t.plan!] ?? 0), 0)
  const arr = mrr * 12

  const planCounts: Record<string, number> = {}
  for (const t of rows) {
    const p = t.plan ?? 'free'
    planCounts[p] = (planCounts[p] ?? 0) + 1
  }

  return (
    <div className="p-8 max-w-7xl space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
          <h1 className="text-3xl font-black text-white tracking-tight">Platform Financials</h1>
          <p className="text-zinc-500 text-sm mt-1">Revenue across the Turn4 network</p>
        </div>
        <span className="text-[10px] font-black tracking-[0.14em] uppercase text-amber-400 bg-amber-400/10 border border-amber-400/20 px-2.5 py-1 rounded-lg">
          Stripe Coming Soon
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Monthly Recurring Revenue', value: `$${mrr.toLocaleString()}`, sub: 'active paid plans' },
          { label: 'Annual Run Rate', value: `$${arr.toLocaleString()}`, sub: 'MRR × 12' },
          { label: 'Paid Tracks', value: activePaid.length.toString(), sub: 'on a paid plan' },
          { label: 'Total Tracks', value: rows.length.toString(), sub: 'all time' },
        ].map((s) => (
          <div key={s.label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
            <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-3">{s.label}</p>
            <p className="text-3xl font-black text-[#E8651A] tabular-nums mb-1">{s.value}</p>
            <p className="text-xs text-zinc-600">{s.sub}</p>
          </div>
        ))}
      </div>

      <div>
        <h2 className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-3">Plan Breakdown</h2>
        <div className="grid grid-cols-4 gap-4">
          {(['elite', 'pro', 'starter', 'free'] as const).map((plan) => (
            <div key={plan} className="bg-[#111111] border border-zinc-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded border ${PLAN_STYLES[plan]}`}>
                  {plan}
                </span>
                <span className="text-zinc-500 text-xs">{PLAN_PRICING[plan] > 0 ? `$${PLAN_PRICING[plan]}/mo` : 'Free'}</span>
              </div>
              <p className="text-2xl font-black text-white tabular-nums">{planCounts[plan] ?? 0}</p>
              <p className="text-xs text-zinc-600 mt-1">tracks</p>
              <p className="text-sm font-semibold text-[#E8651A] mt-2">
                ${((planCounts[plan] ?? 0) * PLAN_PRICING[plan]).toLocaleString()}/mo
              </p>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-3">Revenue by Track</h2>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-800">
                <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Track</th>
                <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Plan</th>
                <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Status</th>
                <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Monthly</th>
                <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {rows.map((t) => {
                const plan = t.plan ?? 'free'
                const monthly = PLAN_PRICING[plan] ?? 0
                return (
                  <tr key={t.id} className="hover:bg-zinc-800/30 transition-colors">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: t.primary_color ?? '#E8651A' }} />
                        <a href={`/admin/tracks/${t.id}`} className="text-sm font-semibold text-white hover:text-[#E8651A] transition-colors">
                          {t.name}
                        </a>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded border ${PLAN_STYLES[plan]}`}>
                        {plan}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`text-xs font-semibold ${t.is_active ? 'text-green-400' : 'text-zinc-600'}`}>
                        {t.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <span className={`text-sm font-bold tabular-nums ${monthly > 0 ? 'text-[#E8651A]' : 'text-zinc-700'}`}>
                        {monthly > 0 ? `$${monthly}/mo` : '—'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <span className="text-xs text-zinc-500">
                        {new Date(t.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {rows.length === 0 && (
            <div className="px-6 py-12 text-center text-zinc-600 text-sm">No tracks yet</div>
          )}
        </div>
      </div>

      <p className="text-xs text-zinc-700">
        Revenue figures are estimates based on plan pricing. Actual billing via Stripe integration coming soon.
      </p>
    </div>
  )
}
