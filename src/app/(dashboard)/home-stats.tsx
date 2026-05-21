'use client'

import { formatCurrency } from '@/lib/utils'

interface Props {
  driverCount: number
  raceNightCount: number
  totalPurse: number
}

export function DashboardStats({ driverCount, raceNightCount, totalPurse }: Props) {
  return (
    <div className="grid grid-cols-3 gap-4">
      <StatCard
        label="Drivers"
        value={driverCount.toString()}
        sub="at The Handle"
      />
      <StatCard
        label="Race Nights"
        value={raceNightCount.toString()}
        sub="2026 season"
      />
      <StatCard
        label="Purse Paid"
        value={formatCurrency(totalPurse)}
        sub="all time"
        highlight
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
      className={`rounded-2xl border p-6 ${
        highlight
          ? 'border-green-900/30 bg-green-950/10'
          : 'border-white/[0.06] bg-zinc-900/50'
      }`}
    >
      <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mb-3">
        {label}
      </p>
      <p className={`text-4xl font-black leading-none ${highlight ? 'text-green-400' : 'text-white'}`}>
        {value}
      </p>
      <p className="text-xs text-zinc-600 mt-2">{sub}</p>
    </div>
  )
}
