import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatLapTime(seconds: number): string {
  if (seconds < 60) {
    return seconds.toFixed(3)
  }
  const mins = Math.floor(seconds / 60)
  const secs = (seconds % 60).toFixed(3).padStart(6, '0')
  return `${mins}:${secs}`
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount)
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return 'TBD'
  const d = new Date(date)
  if (isNaN(d.getTime())) return 'TBD'
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(d)
}

export function formatDateShort(date: string | Date | null | undefined): string {
  if (!date) return 'TBD'
  const d = new Date(date)
  if (isNaN(d.getTime())) return 'TBD'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d)
}

export function getPositionSuffix(position: number): string {
  const j = position % 10
  const k = position % 100
  if (j === 1 && k !== 11) return `${position}st`
  if (j === 2 && k !== 12) return `${position}nd`
  if (j === 3 && k !== 13) return `${position}rd`
  return `${position}th`
}

export function calculateGap(leaderTime: number, driverTime: number): string {
  const gap = driverTime - leaderTime
  if (gap <= 0) return 'Leader'
  return `+${gap.toFixed(3)}`
}
