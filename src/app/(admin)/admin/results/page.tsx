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

export default function AdminResultsPage() {
  return (
    <div className="p-8 max-w-7xl space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
          <h1 className="text-3xl font-black text-white tracking-tight">Race Results</h1>
          <p className="text-zinc-500 text-sm mt-1">Browse and audit race results from every track on the network.</p>
        </div>
        <span className="mt-1 flex-shrink-0 text-[10px] font-black tracking-[0.14em] uppercase text-amber-400 bg-amber-400/10 border border-amber-400/20 px-2.5 py-1 rounded-lg">
          In Development
        </span>
      </div>

      {/* Placeholder stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <PlaceholderCard label="Total Results" sub="result entries across all tracks" />
        <PlaceholderCard label="Events Completed" sub="race nights with results" />
        <PlaceholderCard label="DNFs / DSQs" sub="incidents logged" />
        <PlaceholderCard label="Results This Month" sub="recent activity" />
      </div>

      {/* What will be here */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-bold text-white">What will be here</h2>
        <ul className="space-y-2.5 text-sm text-zinc-500">
          <li className="flex items-start gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-zinc-600 mt-1.5 flex-shrink-0" />
            Cross-track results browser with filtering by track, date range, and race type
          </li>
          <li className="flex items-start gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-zinc-600 mt-1.5 flex-shrink-0" />
            Override and correction tools for fixing incorrect finishing positions
          </li>
          <li className="flex items-start gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-zinc-600 mt-1.5 flex-shrink-0" />
            CSV/JSON export of all results for a track or date range
          </li>
          <li className="flex items-start gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-zinc-600 mt-1.5 flex-shrink-0" />
            Anomaly detection: flag events missing results or with unusual lap times
          </li>
        </ul>
      </div>

      {/* Placeholder results table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Recent Race Nights</p>
          <div className="flex gap-2">
            <div className="h-7 w-24 bg-zinc-800 rounded animate-pulse" />
            <div className="h-7 w-20 bg-zinc-800 rounded animate-pulse" />
          </div>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-zinc-800">
              <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Event</th>
              <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Track</th>
              <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Date</th>
              <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Entries</th>
              <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 8 }).map((_, i) => (
              <tr key={i} className="border-b border-zinc-800/60">
                <td className="px-6 py-4"><div className="h-4 bg-zinc-800 rounded w-40 animate-pulse" /></td>
                <td className="px-4 py-4"><div className="h-4 bg-zinc-800 rounded w-28 animate-pulse" /></td>
                <td className="px-4 py-4"><div className="h-4 bg-zinc-800 rounded w-20 animate-pulse" /></td>
                <td className="px-4 py-4"><div className="h-4 bg-zinc-800 rounded w-10 animate-pulse ml-auto" /></td>
                <td className="px-6 py-4"><div className="h-4 bg-zinc-800 rounded w-14 animate-pulse ml-auto" /></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="px-6 py-4 border-t border-zinc-800 text-center">
          <p className="text-xs text-zinc-600 italic">Cross-track results browser coming soon</p>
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
