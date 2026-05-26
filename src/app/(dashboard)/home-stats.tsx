'use client'

import { formatCurrency } from '@/lib/utils'

interface Props {
  driverCount: number
  raceNightCount: number
  totalPurse: number
  avgAttendance: number
}

export function DashboardStats({ driverCount, raceNightCount, totalPurse, avgAttendance }: Props) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      <StatCard label="Drivers" value={driverCount.toString()} sub="registered this season" />
      <StatCard label="Race Nights" value={raceNightCount.toString()} sub="completed" />
      <StatCard label="Purse Paid" value={formatCurrency(totalPurse)} sub="this season" highlight />
      <StatCard
        label="Avg Entries"
        value={avgAttendance > 0 ? avgAttendance.toString() : '—'}
        sub="per race night"
      />
    </div>
  )
}

function StatCard({
  label,
  value,
  sub,
  highlight = false,
}: {
  label: string
  value: string
  sub: string
  highlight?: boolean
}) {
  return (
    <div
      className={`rounded-2xl border p-5 ${
        highlight
          ? 'border-green-900/30 bg-green-950/10'
          : 'border-white/[0.06] bg-zinc-900/50'
      }`}
    >
      <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mb-2">{label}</p>
      <p className={`text-3xl font-black leading-none tabular-nums ${highlight ? 'text-green-400' : 'text-white'}`}>
        {value}
      </p>
      <p className="text-xs text-zinc-600 mt-2">{sub}</p>
    </div>
  )
}
