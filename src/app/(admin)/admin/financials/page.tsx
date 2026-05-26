import Link from 'next/link'

function PlaceholderCard({ label, sub, green }: { label: string; sub: string; green?: boolean }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
      <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-2">{label}</p>
      <div className={`h-8 w-28 rounded animate-pulse mb-1 ${green ? 'bg-[#22C55E]/20' : 'bg-zinc-800'}`} />
      <p className="text-xs text-zinc-700">{sub}</p>
    </div>
  )
}

export default function AdminFinancialsPage() {
  return (
    <div className="p-8 max-w-7xl space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
          <h1 className="text-3xl font-black text-white tracking-tight">Platform Financials</h1>
          <p className="text-zinc-500 text-sm mt-1">Revenue, payouts, and financial health across the entire Turn4 network.</p>
        </div>
        <span className="mt-1 flex-shrink-0 text-[10px] font-black tracking-[0.14em] uppercase text-amber-400 bg-amber-400/10 border border-amber-400/20 px-2.5 py-1 rounded-lg">
          In Development
        </span>
      </div>

      {/* Placeholder stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <PlaceholderCard label="Total Platform Revenue" sub="all time" green />
        <PlaceholderCard label="Purse Paid Out" sub="to drivers, all tracks" />
        <PlaceholderCard label="Avg. Entry Fee" sub="across all events" />
        <PlaceholderCard label="Monthly Recurring" sub="subscription tracks" green />
      </div>

      {/* What will be here */}
      <div className="grid grid-cols-2 gap-6">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-bold text-white">What will be here</h2>
          <ul className="space-y-2.5 text-sm text-zinc-500">
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-600 mt-1.5 flex-shrink-0" />
              Network-wide revenue trends — monthly/quarterly/annual charts
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-600 mt-1.5 flex-shrink-0" />
              Per-track financial health: revenue, payouts, profit margin
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-600 mt-1.5 flex-shrink-0" />
              Stripe integration: subscription billing and invoice history
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-600 mt-1.5 flex-shrink-0" />
              Payout verification and reconciliation tools
            </li>
          </ul>
        </div>

        {/* Placeholder mini chart */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
          <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-4">Revenue Trend</p>
          <div className="flex items-end justify-between gap-1 h-24">
            {[40, 55, 35, 70, 60, 80, 65, 90, 75, 85, 72, 95].map((h, i) => (
              <div
                key={i}
                className="flex-1 bg-zinc-800 rounded-t animate-pulse"
                style={{ height: `${h}%`, animationDelay: `${i * 50}ms` }}
              />
            ))}
          </div>
          <div className="flex justify-between mt-2 text-[10px] text-zinc-700">
            <span>Jan</span><span>Mar</span><span>May</span><span>Jul</span><span>Sep</span><span>Nov</span>
          </div>
          <p className="text-xs text-zinc-700 text-center mt-3 italic">Revenue chart coming soon</p>
        </div>
      </div>

      {/* Per-track placeholder table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-800">
          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Revenue by Track</p>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-zinc-800">
              <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Track</th>
              <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Total Revenue</th>
              <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Purse Out</th>
              <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Events</th>
              <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Net</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 5 }).map((_, i) => (
              <tr key={i} className="border-b border-zinc-800/60">
                <td className="px-6 py-4"><div className="h-4 bg-zinc-800 rounded w-36 animate-pulse" /></td>
                <td className="px-4 py-4"><div className="h-4 bg-zinc-800 rounded w-20 animate-pulse ml-auto" /></td>
                <td className="px-4 py-4"><div className="h-4 bg-zinc-800 rounded w-20 animate-pulse ml-auto" /></td>
                <td className="px-4 py-4"><div className="h-4 bg-zinc-800 rounded w-8 animate-pulse ml-auto" /></td>
                <td className="px-6 py-4"><div className="h-4 bg-[#22C55E]/20 rounded w-20 animate-pulse ml-auto" /></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="px-6 py-4 border-t border-zinc-800 text-center">
          <p className="text-xs text-zinc-600 italic">Financial data aggregation coming soon</p>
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
