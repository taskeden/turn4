// Dirt Oval Kart Racing — all smart defaults in one place.
// Every new track gets these until they customize their own.

export const DEFAULT_CLASSES = [
  {
    name: 'Kid Kart',
    short: 'KK',
    sort_order: 1,
    description: 'Entry level class for young drivers, small 50cc engine.',
    color: '#60a5fa',
    min_weight: null,
    min_age: null,
    max_age: 8,
  },
  {
    name: 'Clone / LO206',
    short: 'CL',
    sort_order: 2,
    description: 'World Formula clone engine or Briggs LO206. Most common class.',
    color: '#34d399',
    min_weight: null,
    min_age: null,
    max_age: null,
  },
  {
    name: 'Box Stock Predator',
    short: 'BSP',
    sort_order: 3,
    description: 'Completely stock 212cc Predator engine — zero modifications. Strict tech inspection.',
    color: '#E85D04',
    min_weight: null,
    min_age: null,
    max_age: null,
  },
  {
    name: 'Sportsman',
    short: 'SPT',
    sort_order: 4,
    description: 'Youth class for drivers transitioning from Kid Kart.',
    color: '#a78bfa',
    min_weight: null,
    min_age: 9,
    max_age: 12,
  },
  {
    name: 'Junior',
    short: 'JR',
    sort_order: 5,
    description: 'Teen class before moving to full adult competition.',
    color: '#fb923c',
    min_weight: null,
    min_age: 13,
    max_age: 15,
  },
  {
    name: 'Senior',
    short: 'SR',
    sort_order: 6,
    description: 'Primary adult class.',
    color: '#f87171',
    min_weight: null,
    min_age: 16,
    max_age: null,
  },
  {
    name: 'Open / Unlimited',
    short: 'OP',
    sort_order: 7,
    description: 'Open engine rules. Anything goes within safety regs.',
    color: '#e03a2f',
    min_weight: null,
    min_age: null,
    max_age: null,
  },
  {
    name: 'Limited Modified',
    short: 'LM',
    sort_order: 8,
    description: 'Modified engines with rulebook limits.',
    color: '#facc15',
    min_weight: null,
    min_age: null,
    max_age: null,
  },
  {
    name: 'Heavy / Masters',
    short: 'HM',
    sort_order: 9,
    description: 'Drivers 40+ or heavier weight class. Depends on track rules.',
    color: '#94a3b8',
    min_weight: null,
    min_age: 40,
    max_age: null,
  },
] as const

export const DEFAULT_RACE_FORMAT = {
  hot_laps_per_driver: 3,
  qualifying_method: 'pill_draw' as const, // not time trials — dirt oval standard
  heat_laps: 10,
  bmain_laps: 12,
  feature_laps: 20,
  heat_transfer_spots: 6,  // top 6 from each heat go to feature
  bmain_transfer_spots: 4, // top 4 from B-main transfer to feature
  invert_top_n_for_feature: 0, // no invert by default (some tracks invert top 3-4)
} as const

// Points scale — Feature: 50 down to 8, Heat: 10 down to 1, B-Main: 5 down to 1
export const DEFAULT_POINTS = {
  feature: [50, 45, 42, 40, 38, 36, 34, 32, 30, 28, 26, 24, 22, 20, 18, 16, 14, 12, 10, 8],
  heat: [10, 8, 6, 5, 4, 3, 2, 1],
  bmain: [5, 4, 3, 2, 1],
  bonuses: {
    pole_position: 2,
    hard_charger: 2,   // most positions gained in feature
    race_completion: 2, // finishing the race
  },
  throwaway_rounds: 1,
  must_finish_for_points: true,
} as const

// Tech inspection checklist — every kart must pass before racing
export const TECH_CHECKLIST = [
  { id: 'helmet',        label: 'Helmet',               detail: 'DOT or Snell certified' },
  { id: 'neck_brace',    label: 'Neck Brace',            detail: 'Present and properly worn' },
  { id: 'rib_protector', label: 'Rib Protector',         detail: 'Present, properly fitted' },
  { id: 'gloves',        label: 'Gloves',                detail: 'Present' },
  { id: 'long_sleeves',  label: 'Long Sleeves & Pants',  detail: 'Full coverage required' },
  { id: 'closed_shoes',  label: 'Closed-Toe Shoes',      detail: 'No sandals or open toe' },
  { id: 'front_bumper',  label: 'Front Bumper',          detail: 'Present and legal to rulebook' },
  { id: 'rear_bumper',   label: 'Rear Bumper',           detail: 'Present and legal to rulebook' },
  { id: 'nerf_bars',     label: 'Nerf Bars',             detail: 'Both sides present' },
  { id: 'chain_guard',   label: 'Chain Guard',           detail: 'Present' },
  { id: 'kill_switch',   label: 'Kill Switch',           detail: 'Functioning properly' },
  { id: 'throttle_spring', label: 'Throttle Return Spring', detail: 'Functioning, returns to idle' },
  { id: 'weight',        label: 'Lead Weight',           detail: 'Painted white, securely bolted' },
  { id: 'transponder',   label: 'Transponder',           detail: 'Installed and functioning' },
  { id: 'kart_number',   label: 'Kart Number',           detail: 'Visible on front and both sides' },
] as const

export type TechCheckItemId = typeof TECH_CHECKLIST[number]['id']

// Weigh-in config — who goes to scales after each race type
export const WEIGH_IN_RULES = {
  feature_top_n: 5,
  heat_top_n: 3,
} as const
