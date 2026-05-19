export * from './database'

// ─── Composed / app-level types ───────────────────────────────────────────────

import type { Driver, Event, Class, Result, PointsStanding, RentalKart } from './database'

export interface DriverWithName extends Driver {
  display_name: string
}

export interface EventWithClasses extends Event {
  event_classes: Array<{
    id: string
    class: Class
    entry_count: number
    entry_fee: number | null
    billing_type: string
    session_minutes: number | null
  }>
}

export interface LiveSessionDriver {
  driver_id: string
  driver_name: string
  kart_number: string
  best_lap: number | null
  last_lap: number | null
  total_laps: number
  gap_to_leader: string
  position: number
}

export interface SessionLeaderboard {
  session_id: string
  session_name: string
  is_live: boolean
  drivers: LiveSessionDriver[]
}

export interface FleetStatus {
  available: RentalKart[]
  in_use: RentalKart[]
  maintenance: RentalKart[]
}

export interface DashboardStats {
  today_sessions: number
  active_karts: number
  today_revenue: number
  monthly_revenue: number
  active_members: number
  pending_waivers: number
}

export interface PointsStandingWithDriver extends PointsStanding {
  driver: Driver
}

export interface ResultWithDriver extends Result {
  driver: Driver
}
