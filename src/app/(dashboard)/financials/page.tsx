import { createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { formatCurrency, formatDateShort } from '@/lib/utils'
import { AddFinancialsButton } from './add-financials-form'

export default async function FinancialsPage() {
  const supabase = createAdminClient()
  const activeTenantId = await getActiveTenantId()
  const yearStart = `${new Date().getFullYear()}-01-01`

  const [financialsResult, eventsResult] = await Promise.all([
    supabase
      .from('event_financials')
      .select('*, events!inner(name, event_date, event_type, tenant_id)')
      .eq('tenant_id', activeTenantId)
      .order('created_at', { ascending: false })
      .limit(50),

    // All events this year for the Add Financials form
    supabase
      .from('events')
      .select('id, name, event_date')
      .eq('tenant_id', activeTenantId)
      .gte('event_date', yearStart)
      .order('event_date', { ascending: false })
      .limit(30),
  ])

  const allFinancials = financialsResult.data ?? []
  const allEvents = (eventsResult.data ?? []) as Array<{ id: string; name: string; event_date: string }>

  const totalEntryFees = allFinancials.reduce((sum, f) => sum + Number(f.entry_revenue), 0)
  const totalGateRevenue = allFinancials.reduce((sum, f) => sum + Number(f.gate_revenue), 0)
  const totalPursePaid = allFinancials.reduce((sum, f) => sum + Number(f.total_purse), 0)
  const totalNet = allFinancials.reduce((sum, f) => sum + Number(f.net_revenue), 0)

  const existingByEvent: Record<string, {
    event_id: string
    entry_revenue: number
    gate_revenue: number
    other_revenue: number
    total_purse: number
    total_expenses: number
    net_revenue: number
    notes: string | null
  }> = {}
  for (const f of allFinancials) {
    existingByEvent[f.event_id] = {
      event_id: f.event_id,
      entry_revenue: Number(f.entry_revenue),
      gate_revenue: Number(f.gate_revenue),
      other_revenue: Number(f.other_revenue),
      total_purse: Number(f.total_purse),
      total_expenses: Number(f.total_expenses),
      net_revenue: Number(f.net_revenue),
      notes: f.notes as string | null,
    }
  }

  return (
    <div className="p-6 md:p-8 max-w-5xl space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">Financials</h1>
          <p className="text-zinc-500 text-sm mt-1">{new Date().getFullYear()} season P&L</p>
        </div>
        {allEvents.length > 0 && (
          <AddFinancialsButton events={allEvents} existingByEvent={existingByEvent} />
        )}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <SummaryCard label="Entry Fees" value={formatCurrency(totalEntryFees)} />
        <SummaryCard label="Gate Revenue" value={formatCurrency(totalGateRevenue)} />
        <SummaryCard label="Purse Paid Out" value={formatCurrency(totalPursePaid)} warn />
        <SummaryCard
          label="Net Profit"
          value={formatCurrency(totalNet)}
          profit={totalNet}
        />
      </div>

      {/* Event table */}
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.06]">
          <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Event Breakdown</h2>
        </div>

        {allFinancials.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-zinc-500 text-sm mb-2">No financial records yet.</p>
            <p className="text-zinc-700 text-xs">Click &ldquo;Add Financials&rdquo; above to enter data for a race night.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  <th className="text-left px-6 py-3 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Event</th>
                  <th className="text-right px-4 py-3 text-[10px] font-bold text-zinc-500 uppercase tracking-wider hidden sm:table-cell">Entries</th>
                  <th className="text-right px-4 py-3 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Entry Rev</th>
                  <th className="text-right px-4 py-3 text-[10px] font-bold text-zinc-500 uppercase tracking-wider hidden md:table-cell">Gate</th>
                  <th className="text-right px-4 py-3 text-[10px] font-bold text-zinc-500 uppercase tracking-wider hidden md:table-cell">Purse</th>
                  <th className="text-right px-6 py-3 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Net</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {allFinancials.map((f) => {
                  const net = Number(f.net_revenue)
                  return (
                    <tr key={f.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-6 py-4">
                        <p className="text-white font-medium">
                          {/* @ts-ignore — joined relation */}
                          {f.events?.name ?? '—'}
                        </p>
                        <p className="text-xs text-zinc-600">
                          {/* @ts-ignore */}
                          {f.events?.event_date ? formatDateShort(f.events.event_date) : ''}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-right text-zinc-500 hidden sm:table-cell">{f.total_entries}</td>
                      <td className="px-4 py-4 text-right text-zinc-300">{formatCurrency(Number(f.entry_revenue))}</td>
                      <td className="px-4 py-4 text-right text-zinc-300 hidden md:table-cell">{formatCurrency(Number(f.gate_revenue))}</td>
                      <td className="px-4 py-4 text-right text-zinc-500 hidden md:table-cell">{formatCurrency(Number(f.total_purse))}</td>
                      <td className={`px-6 py-4 text-right font-black ${net >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {formatCurrency(net)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

function SummaryCard({
  label,
  value,
  profit,
  warn = false,
}: {
  label: string
  value: string
  profit?: number
  warn?: boolean
}) {
  const isProfit = profit !== undefined
  const positive = isProfit ? profit >= 0 : true
  return (
    <div className={`rounded-2xl border p-5 ${
      warn ? 'bg-zinc-900/50 border-white/[0.06]' :
      isProfit
        ? positive ? 'border-green-900/30 bg-green-950/10' : 'border-red-900/30 bg-red-950/10'
        : 'border-white/[0.06] bg-zinc-900/50'
    }`}>
      <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mb-2">{label}</p>
      <p className={`text-2xl font-black tabular-nums leading-none ${
        warn ? 'text-zinc-400' :
        isProfit
          ? positive ? 'text-green-400' : 'text-red-400'
          : 'text-white'
      }`}>
        {value}
      </p>
    </div>
  )
}
