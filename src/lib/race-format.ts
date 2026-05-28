export interface RaceSession {
  id: string
  name: string
  type: string
  enabled: boolean
  duration_type: 'laps' | 'minutes'
  duration: number
  sort_order: number
}

export interface RaceFormat {
  sessions: RaceSession[]
  max_transfer_to_feature: number
  qualifying_method: string
}

export const DEFAULT_SESSIONS: RaceSession[] = [
  { id: 'hot_laps',    name: 'Hot Laps',     type: 'practice',    enabled: true,  duration_type: 'laps', duration: 3,  sort_order: 1 },
  { id: 'qualifying',  name: 'Qualifying',   type: 'qualifying',  enabled: false, duration_type: 'laps', duration: 2,  sort_order: 2 },
  { id: 'heat_races',  name: 'Heat Races',   type: 'heat',        enabled: true,  duration_type: 'laps', duration: 10, sort_order: 3 },
  { id: 'dash',        name: 'Dash',         type: 'dash',        enabled: false, duration_type: 'laps', duration: 5,  sort_order: 4 },
  { id: 'semi',        name: 'Semi Feature', type: 'semi',        enabled: false, duration_type: 'laps', duration: 12, sort_order: 5 },
  { id: 'b_main',      name: 'B-Main',       type: 'b_main',      enabled: true,  duration_type: 'laps', duration: 12, sort_order: 6 },
  { id: 'c_main',      name: 'C-Main',       type: 'c_main',      enabled: false, duration_type: 'laps', duration: 10, sort_order: 7 },
  { id: 'lcq',         name: 'LCQ',          type: 'lcq',         enabled: false, duration_type: 'laps', duration: 8,  sort_order: 8 },
  { id: 'consolation', name: 'Consolation',  type: 'consolation', enabled: false, duration_type: 'laps', duration: 8,  sort_order: 9 },
  { id: 'feature',     name: 'Feature',      type: 'feature',     enabled: true,  duration_type: 'laps', duration: 20, sort_order: 10 },
]

export const DEFAULT_RACE_FORMAT: RaceFormat = {
  sessions: DEFAULT_SESSIONS,
  max_transfer_to_feature: 6,
  qualifying_method: 'pill_draw',
}

export function normalizeRaceFormat(raw: unknown): RaceFormat {
  if (!raw || typeof raw !== 'object') return DEFAULT_RACE_FORMAT
  const r = raw as Record<string, unknown>
  const sessions = Array.isArray(r.sessions)
    ? (r.sessions as RaceSession[])
    : DEFAULT_SESSIONS
  return {
    sessions,
    max_transfer_to_feature: typeof r.max_transfer_to_feature === 'number' ? r.max_transfer_to_feature : 6,
    qualifying_method: typeof r.qualifying_method === 'string' ? r.qualifying_method : 'pill_draw',
  }
}
