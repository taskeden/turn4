import type { Event, Entry, Race, Lineup, Result, Class, EventClass, Driver } from '@/types/database'

export type RaceNightStage =
  | 'checkin'
  | 'hotlaps'
  | 'heat_lineups'
  | 'heat_results'
  | 'bmain'
  | 'feature'
  | 'payouts'

export interface PillDrawMap {
  [entryId: string]: number
}

export interface TechStatusMap {
  [entryId: string]: 'pending' | 'passed' | 'failed'
}

export interface WeighInResult {
  driverId: string
  weight: number | null
  result: 'pass' | 'fail' | 'pending'
  action?: 'dq' | 'protest' | null
}

export interface RaceNightMeta {
  stage: RaceNightStage
  pillDraw: PillDrawMap
  pillDrawLocked: { [classId: string]: boolean }
  techStatus: TechStatusMap
  hotLaps: { condition: string; notes: string }
  featureFlag: 'green' | 'yellow' | 'red' | null
  weighIn: { [raceId: string]: WeighInResult[] }
}

export interface EntryWithDriver extends Entry {
  drivers: Pick<Driver, 'first_name' | 'last_name'> | null
  car_color?: string
}

export interface EventClassWithClass extends EventClass {
  status?: string | null
  classes: Pick<Class, 'id' | 'name' | 'sort_order' | 'min_weight'> | null
}

export interface RaceWithLineupAndResults extends Race {
  lineups: (Lineup & { drivers: Pick<Driver, 'first_name' | 'last_name'> | null })[]
  results: (Result & { drivers: Pick<Driver, 'first_name' | 'last_name'> | null })[]
  event_classes: EventClassWithClass | null
}

export interface PreRegistrationRow {
  id: string
  class_id: string
  driver_id: string | null
  status: string
  driver_name: string
  class_name: string
}

export interface RaceNightData {
  event: Event
  entries: EntryWithDriver[]
  eventClasses: EventClassWithClass[]
  races: RaceWithLineupAndResults[]
  meta: RaceNightMeta
  checkedInCount: number
  preRegistrations: PreRegistrationRow[]
}

export const STAGE_ORDER: RaceNightStage[] = [
  'checkin',
  'hotlaps',
  'heat_lineups',
  'heat_results',
  'bmain',
  'feature',
  'payouts',
]

export const STAGE_LABELS: Record<RaceNightStage, string> = {
  checkin: 'Gate Check-In',
  hotlaps: 'Hot Laps',
  heat_lineups: 'Heat Lineups',
  heat_results: 'Heat Results',
  bmain: 'B-Main',
  feature: 'Feature',
  payouts: 'Payouts',
}

export const DEFAULT_META: RaceNightMeta = {
  stage: 'checkin',
  pillDraw: {},
  pillDrawLocked: {},
  techStatus: {},
  hotLaps: { condition: '', notes: '' },
  featureFlag: null,
  weighIn: {},
}
