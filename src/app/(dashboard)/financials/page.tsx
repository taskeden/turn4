import { createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { formatCurrency, formatDateShort } from '@/lib/utils'

export default async function FinancialsPage() {
  const supabase = createAdminClient()
  const activeTenantId = await getActiveTenantId()

  const { data: financials } = await supabase
    .from('event_financials')
    .select('*, events!inner(name, event_date, event_type, tenant_id)')
    .eq('tenant_id', activeTenantId)
    .order('created_at', { ascending: false })
    .limit(20)

  const allFinancials = financials ?? []

  const totalRevenue = allFinancials.reduce((sum, f) => sum + Number(f.net_revenue), 0)
  const totalEntryRevenue = allFinancials.reduce((sum, f) => sum + Number(f.entry_revenue), 0)
  const totalGateRevenue = allFinancials.reduce((sum, f) => sum + Number(f.gate_revenue), 0)

  return (
    <div className="p-8 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Financials</h1>
        <p className="text-zinc-400 mt-1">P&L per event — revenue, payouts, and net across sessions</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <p className="text-sm text-zinc-400">Total Net Revenue</p>
          <p className={`text-3xl font-bold mt-1 ${totalRevenue >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {formatCurrency(totalRevenue)}
          </p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <p className="text-sm text-zinc-400">Entry / Session Revenue</p>
          <p className="text-3xl font-bold text-zinc-300 mt-1">{formatCurrency(totalEntryRevenue)}</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <p className="text-sm text-zinc-400">Gate / Spectator Revenue</p>
          <p className="text-3xl font-bold text-zinc-300 mt-1">{formatCurrency(totalGateRevenue)}</p>
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-800">
          <h2 className="text-base font-semibold text-white">Event Breakdown</h2>
        </div>

        {allFinancials.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-zinc-500 text-sm">No financial records yet. They are created when events are completed.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800">
                <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Event</th>
                <th className="text-right px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Entries</th>
                <th className="text-right px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Entry Rev</th>
                <th className="text-right px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Gate</th>
                <th className="text-right px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Purse</th>
                <th className="text-right px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Net</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {allFinancials.map((f) => (
                <tr key={f.id} className="hover:bg-zinc-800/50 transition-colors">
                  <td className="px-6 py-4">
                    <p className="text-white font-medium">
                      {/* @ts-ignore — joined relation */}
                      {f.events?.name ?? '—'}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {/* @ts-ignore */}
                      {f.events?.event_date ? formatDateShort(f.events.event_date) : ''}
                    </p>
                  </td>
                  <td className="px-6 py-4 text-right text-zinc-400">{f.total_entries}</td>
                  <td className="px-6 py-4 text-right text-zinc-300">{formatCurrency(Number(f.entry_revenue))}</td>
                  <td className="px-6 py-4 text-right text-zinc-300">{formatCurrency(Number(f.gate_revenue))}</td>
                  <td className="px-6 py-4 text-right text-zinc-400">{formatCurrency(Number(f.total_purse))}</td>
                  <td className={`px-6 py-4 text-right font-bold ${Number(f.net_revenue) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {formatCurrency(Number(f.net_revenue))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
