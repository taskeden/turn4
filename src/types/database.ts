// Hand-written types mirroring the Supabase/Prisma schema.
// Run `npx supabase gen types typescript` after migrations to replace with generated types.

export type UserRole = 'admin' | 'track_admin' | 'staff' | 'driver' | 'fan'
export type TrackType = 'go_kart' | 'dirt_oval' | 'asphalt_oval' | 'drag_strip' | 'road_course'
export type TrackSurface = 'dirt' | 'asphalt' | 'concrete' | 'go_kart_asphalt' | 'go_kart_concrete'
export type TrackShape = 'oval' | 'road_course' | 'drag_strip' | 'go_kart'
export type EventStatus = 'draft' | 'published' | 'open' | 'in_progress' | 'completed' | 'cancelled'
export type EventType = 'points_race' | 'special_event' | 'arrive_and_drive' | 'rental_session' | 'practice_session' | 'kart_league' | 'junior_program' | 'endurance' | 'test_and_tune'
export type SessionType = 'timed_practice' | 'arrive_and_drive' | 'points_race' | 'endurance' | 'rental'
export type ClassStatus = 'active' | 'inactive'
export type KartClassType = 'rental' | 'arrive_and_drive' | 'junior' | 'senior' | 'arrive_and_drive_cadet'
export type EntryStatus = 'pending' | 'approved' | 'confirmed' | 'checked_in' | 'scratched' | 'dns' | 'dnf' | 'dq'
export type RaceType = 'heat' | 'feature' | 'qualifier' | 'practice' | 'arrive_and_drive' | 'rental_session' | 'kart_league_round'
export type RaceStatus = 'scheduled' | 'staged' | 'in_progress' | 'caution' | 'red_flag' | 'complete' | 'cancelled'
export type SurfaceCondition = 'dry' | 'wet' | 'damp' | 'tacky' | 'slick'
export type MembershipStatus = 'active' | 'expired' | 'cancelled' | 'pending'
export type MembershipType = 'season_pass' | 'arrive_and_drive_package' | 'practice_pass' | 'points_license' | 'junior_program'
export type BillingType = 'per_entry' | 'per_session' | 'membership_included' | 'hourly' | 'flat_rate'
export type RentalKartStatus = 'available' | 'in_use' | 'maintenance' | 'retired'
export type WaiverStatus = 'pending' | 'signed' | 'expired'

// ─── Table Row Types ──────────────────────────────────────────────────────────

export interface Tenant {
  id: string
  name: string
  slug: string
  track_type: TrackType
  surface: TrackSurface | null
  shape: TrackShape | null
  city: string | null
  state: string | null
  country: string
  timezone: string
  logo_url: string | null
  banner_url: string | null
  website: string | null
  phone: string | null
  email: string | null
  description: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type TenantInsert = Omit<Tenant, 'id' | 'created_at' | 'updated_at'>
export type TenantUpdate = Partial<TenantInsert>

export interface Profile {
  id: string
  tenant_id: string
  role: UserRole
  full_name: string | null
  email: string | null
  phone: string | null
  avatar_url: string | null
  created_at: string
  updated_at: string
}

export type ProfileInsert = Omit<Profile, 'created_at' | 'updated_at'>
export type ProfileUpdate = Partial<Omit<Profile, 'id' | 'tenant_id' | 'created_at' | 'updated_at'>>

export interface Membership {
  id: string
  tenant_id: string
  profile_id: string
  type: MembershipType
  status: MembershipStatus
  starts_at: string
  expires_at: string
  price_paid: number | null
  stripe_sub_id: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export type MembershipInsert = Omit<Membership, 'id' | 'created_at' | 'updated_at'>
export type MembershipUpdate = Partial<Omit<Membership, 'id' | 'tenant_id' | 'profile_id' | 'created_at' | 'updated_at'>>

export interface Driver {
  id: string
  profile_id: string | null
  first_name: string
  last_name: string
  hometown: string | null
  state: string | null
  birthdate: string | null
  license_number: string | null
  photo_url: string | null
  bio: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type DriverInsert = Omit<Driver, 'id' | 'created_at' | 'updated_at'>
export type DriverUpdate = Partial<Omit<Driver, 'id' | 'created_at' | 'updated_at'>>

export interface Car {
  id: string
  driver_id: string
  number: string
  make: string | null
  model: string | null
  year: number | null
  color: string | null
  notes: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type CarInsert = Omit<Car, 'id' | 'created_at' | 'updated_at'>
export type CarUpdate = Partial<Omit<Car, 'id' | 'driver_id' | 'created_at' | 'updated_at'>>

export interface Transponder {
  id: string
  driver_id: string
  car_id: string | null
  transponder_number: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export type TransponderInsert = Omit<Transponder, 'id' | 'created_at' | 'updated_at'>
export type TransponderUpdate = Partial<Omit<Transponder, 'id' | 'driver_id' | 'created_at' | 'updated_at'>>

export interface RentalKart {
  id: string
  tenant_id: string
  kart_number: string
  make: string | null
  model: string | null
  engine_size: string | null
  class_type: KartClassType
  status: RentalKartStatus
  last_maintained: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export type RentalKartInsert = Omit<RentalKart, 'id' | 'created_at' | 'updated_at'>
export type RentalKartUpdate = Partial<Omit<RentalKart, 'id' | 'tenant_id' | 'created_at' | 'updated_at'>>

export interface KartSession {
  id: string
  event_id: string
  kart_id: string | null
  driver_id: string | null
  started_at: string | null
  ended_at: string | null
  best_lap: number | null
  total_laps: number
  notes: string | null
  created_at: string
}

export type KartSessionInsert = Omit<KartSession, 'id' | 'created_at'>
export type KartSessionUpdate = Partial<Omit<KartSession, 'id' | 'event_id' | 'created_at'>>

export interface WaiverTemplate {
  id: string
  tenant_id: string
  title: string
  body: string
  version: number
  is_active: boolean
  created_at: string
}

export type WaiverTemplateInsert = Omit<WaiverTemplate, 'id' | 'created_at'>

export interface Waiver {
  id: string
  template_id: string
  profile_id: string | null
  driver_id: string | null
  status: WaiverStatus
  signed_at: string | null
  ip_address: string | null
  expires_at: string | null
  created_at: string
}

export type WaiverInsert = Omit<Waiver, 'id' | 'created_at'>

export interface Event {
  id: string
  tenant_id: string
  name: string
  description: string | null
  event_type: EventType
  session_type: SessionType | null
  status: EventStatus
  event_date: string
  doors_open: string | null
  race_start: string | null
  registration_opens: string | null
  registration_closes: string | null
  max_entries: number | null
  entry_fee: number | null
  spectator_fee: number | null
  surface_condition: SurfaceCondition | null
  is_public: boolean
  flyer_url: string | null
  notes: string | null
  weather_notes: string | null
  settings: Record<string, unknown> | null
  created_at: string
  updated_at: string
}

export type EventInsert = Omit<Event, 'id' | 'created_at' | 'updated_at'>
export type EventUpdate = Partial<Omit<Event, 'id' | 'tenant_id' | 'created_at' | 'updated_at'>>

export interface Class {
  id: string
  tenant_id: string
  name: string
  description: string | null
  kart_type: KartClassType | null
  min_weight: number | null
  max_weight: number | null
  min_age: number | null
  max_age: number | null
  status: ClassStatus
  sort_order: number
  created_at: string
  updated_at: string
}

export type ClassInsert = Omit<Class, 'id' | 'created_at' | 'updated_at'>
export type ClassUpdate = Partial<Omit<Class, 'id' | 'tenant_id' | 'created_at' | 'updated_at'>>

export interface EventClass {
  id: string
  event_id: string
  class_id: string
  billing_type: BillingType
  entry_fee: number | null
  max_entries: number | null
  purse: number | null
  laps: number | null
  session_minutes: number | null
  created_at: string
}

export type EventClassInsert = Omit<EventClass, 'id' | 'created_at'>

export interface Entry {
  id: string
  event_id: string
  event_class_id: string
  driver_id: string
  car_id: string | null
  status: EntryStatus
  car_number: string | null
  transponder_number: string | null
  entry_fee_paid: number | null
  stripe_pi_id: string | null
  waiver_signed: boolean
  notes: string | null
  created_at: string
  updated_at: string
}

export type EntryInsert = Omit<Entry, 'id' | 'created_at' | 'updated_at'>
export type EntryUpdate = Partial<Omit<Entry, 'id' | 'event_id' | 'created_at' | 'updated_at'>>

export interface Race {
  id: string
  event_id: string
  event_class_id: string
  race_type: RaceType
  race_status: RaceStatus
  race_number: number | null
  scheduled_laps: number | null
  laps_completed: number
  started_at: string | null
  completed_at: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export type RaceInsert = Omit<Race, 'id' | 'created_at' | 'updated_at'>
export type RaceUpdate = Partial<Omit<Race, 'id' | 'event_id' | 'created_at' | 'updated_at'>>

export interface Lineup {
  id: string
  race_id: string
  driver_id: string
  starting_position: number
  car_number: string | null
  created_at: string
}

export type LineupInsert = Omit<Lineup, 'id' | 'created_at'>

export interface Result {
  id: string
  race_id: string
  driver_id: string
  finishing_position: number | null
  starting_position: number | null
  laps_completed: number
  best_lap: number | null
  total_time: number | null
  status: EntryStatus
  points_earned: number | null
  payout: number | null
  payout_paid: boolean
  is_official: boolean
  created_at: string
  updated_at: string
}

export type ResultInsert = Omit<Result, 'id' | 'created_at' | 'updated_at'>
export type ResultUpdate = Partial<Omit<Result, 'id' | 'race_id' | 'driver_id' | 'created_at' | 'updated_at'>>

export interface LapTime {
  id: string
  result_id: string
  lap_number: number
  lap_time: number
  created_at: string
}

export type LapTimeInsert = Omit<LapTime, 'id' | 'created_at'>

export interface Series {
  id: string
  tenant_id: string
  name: string
  year: number
  description: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type SeriesInsert = Omit<Series, 'id' | 'created_at' | 'updated_at'>

export interface PointsProgram {
  id: string
  series_id: string
  class_id: string
  name: string
  points_structure: Record<number, number> | null
  created_at: string
  updated_at: string
}

export type PointsProgramInsert = Omit<PointsProgram, 'id' | 'created_at' | 'updated_at'>

export interface PointsStanding {
  id: string
  points_program_id: string
  driver_id: string
  points: number
  wins: number
  top_fives: number
  starts: number
  position: number | null
  created_at: string
  updated_at: string
}

export type PointsStandingInsert = Omit<PointsStanding, 'id' | 'created_at' | 'updated_at'>
export type PointsStandingUpdate = Partial<Omit<PointsStanding, 'id' | 'points_program_id' | 'driver_id' | 'created_at' | 'updated_at'>>

export interface EventFinancials {
  id: string
  event_id: string
  tenant_id: string
  total_entries: number
  entry_revenue: number
  gate_revenue: number
  sponsor_revenue: number
  other_revenue: number
  total_purse: number
  total_expenses: number
  net_revenue: number
  notes: string | null
  created_at: string
  updated_at: string
}

export type EventFinancialsInsert = Omit<EventFinancials, 'id' | 'created_at' | 'updated_at'>
export type EventFinancialsUpdate = Partial<Omit<EventFinancials, 'id' | 'event_id' | 'tenant_id' | 'created_at' | 'updated_at'>>

export interface Sponsor {
  id: string
  tenant_id: string
  name: string
  logo_url: string | null
  website: string | null
  contact: string | null
  amount: number | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type SponsorInsert = Omit<Sponsor, 'id' | 'created_at' | 'updated_at'>

export interface TenantConfigValues {
  primary_color: string
  secondary_color: string
  track_nickname: string
  race_director: string | null
  race_format: 'heat_bmain_feature' | 'heat_feature' | 'feature_only'
  points_enabled: boolean
  financials_enabled: boolean
  active_class_ids: string[]
  throwaway_rounds: number
  track_length_desc: string | null
  tenant_slug: string
}

export interface TenantConfig {
  id: string
  tenant_id: string
  config: TenantConfigValues
  created_at: string
  updated_at: string
}

export type TenantConfigInsert = Omit<TenantConfig, 'id' | 'created_at' | 'updated_at'>
export type TenantConfigUpdate = Partial<Omit<TenantConfig, 'id' | 'tenant_id' | 'created_at' | 'updated_at'>>

// ─── Supabase Database shape (for createClient generic) ──────────────────────

type NoRelationships = { Relationships: [] }

export interface Database {
  public: {
    Tables: {
      tenants: { Row: Tenant; Insert: TenantInsert; Update: TenantUpdate } & NoRelationships
      profiles: { Row: Profile; Insert: ProfileInsert; Update: ProfileUpdate } & NoRelationships
      memberships: { Row: Membership; Insert: MembershipInsert; Update: MembershipUpdate } & NoRelationships
      tenant_memberships: { Row: Membership; Insert: MembershipInsert; Update: MembershipUpdate } & NoRelationships
      drivers: { Row: Driver; Insert: DriverInsert; Update: DriverUpdate } & NoRelationships
      cars: { Row: Car; Insert: CarInsert; Update: CarUpdate } & NoRelationships
      transponders: { Row: Transponder; Insert: TransponderInsert; Update: TransponderUpdate } & NoRelationships
      rental_karts: { Row: RentalKart; Insert: RentalKartInsert; Update: RentalKartUpdate } & NoRelationships
      kart_sessions: { Row: KartSession; Insert: KartSessionInsert; Update: KartSessionUpdate } & NoRelationships
      waiver_templates: { Row: WaiverTemplate; Insert: WaiverTemplateInsert; Update: WaiverTemplateInsert } & NoRelationships
      waivers: { Row: Waiver; Insert: WaiverInsert; Update: WaiverInsert } & NoRelationships
      events: { Row: Event; Insert: EventInsert; Update: EventUpdate } & NoRelationships
      classes: { Row: Class; Insert: ClassInsert; Update: ClassUpdate } & NoRelationships
      event_classes: { Row: EventClass; Insert: EventClassInsert; Update: EventClassInsert } & NoRelationships
      entries: { Row: Entry; Insert: EntryInsert; Update: EntryUpdate } & NoRelationships
      races: { Row: Race; Insert: RaceInsert; Update: RaceUpdate } & NoRelationships
      lineups: { Row: Lineup; Insert: LineupInsert; Update: LineupInsert } & NoRelationships
      results: { Row: Result; Insert: ResultInsert; Update: ResultUpdate } & NoRelationships
      lap_times: { Row: LapTime; Insert: LapTimeInsert; Update: LapTimeInsert } & NoRelationships
      series: { Row: Series; Insert: SeriesInsert; Update: SeriesInsert } & NoRelationships
      points_programs: { Row: PointsProgram; Insert: PointsProgramInsert; Update: PointsProgramInsert } & NoRelationships
      points_standings: { Row: PointsStanding; Insert: PointsStandingInsert; Update: PointsStandingUpdate } & NoRelationships
      event_financials: { Row: EventFinancials; Insert: EventFinancialsInsert; Update: EventFinancialsUpdate } & NoRelationships
      sponsors: { Row: Sponsor; Insert: SponsorInsert; Update: SponsorInsert } & NoRelationships
      tenant_config: { Row: TenantConfig; Insert: TenantConfigInsert; Update: TenantConfigUpdate } & NoRelationships
    }
    Views: Record<never, never>
    Functions: Record<never, never>
    Enums: {
      user_role: UserRole
      track_type: TrackType
      track_surface: TrackSurface
      track_shape: TrackShape
      event_status: EventStatus
      event_type: EventType
      class_status: ClassStatus
      kart_class_type: KartClassType
      entry_status: EntryStatus
      race_type: RaceType
      race_status: RaceStatus
      surface_condition: SurfaceCondition
      membership_status: MembershipStatus
      membership_type: MembershipType
      billing_type: BillingType
      rental_kart_status: RentalKartStatus
      waiver_status: WaiverStatus
    }
  }
}
