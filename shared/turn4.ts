/** Turn4 shared domain constants used by both client and server. */

export const TURN4_ROLES = ["driver", "track_owner", "fan"] as const;
export type Turn4Role = (typeof TURN4_ROLES)[number];

export const BADGE_KEYS = [
  "first_win",
  "feature_winner",
  "backyard_champ",
  "podium_streak",
  "fast_lap",
  "rookie_of_the_year",
] as const;
export type BadgeKey = (typeof BADGE_KEYS)[number];

/** Exact display names per product spec. Do not alter wording. */
export const BADGE_LABELS: Record<BadgeKey, string> = {
  first_win: "First Win",
  feature_winner: "Feature Winner",
  backyard_champ: "Backyard Champ",
  podium_streak: "Podium Streak",
  fast_lap: "Fast Lap",
  rookie_of_the_year: "Rookie of the Year",
};

export const BADGE_DESCRIPTIONS: Record<BadgeKey, string> = {
  first_win: "Won their very first race on Turn4.",
  feature_winner: "Took the checkered flag in a feature race.",
  backyard_champ: "Crowned champion at a backyard track.",
  podium_streak: "Finished on the podium in consecutive races.",
  fast_lap: "Set the fastest lap of an event.",
  rookie_of_the_year: "Top rookie of the season.",
};

export const TROPHY_TIERS = ["gold", "silver", "bronze", "special"] as const;
export type TrophyTier = (typeof TROPHY_TIERS)[number];

export const TIER_COLORS: Record<TrophyTier, string> = {
  gold: "#FFC21A",
  silver: "#C7CBD1",
  bronze: "#CD7F32",
  special: "#FF5A1F",
};

export const TROPHY_ICONS = [
  "trophy",
  "flag",
  "star",
  "medal",
  "crown",
  "bolt",
  "wheel",
  "fire",
] as const;
export type TrophyIcon = (typeof TROPHY_ICONS)[number];

export const REACTION_TYPES = ["checkered", "trophy", "fire"] as const;
export type ReactionType = (typeof REACTION_TYPES)[number];

export const REACTION_EMOJI: Record<ReactionType, string> = {
  checkered: "🏁",
  trophy: "🏆",
  fire: "🔥",
};

export const TRACK_TYPES = [
  "dirt_oval",
  "asphalt",
  "road_course",
  "backyard",
  "other",
] as const;
export type TrackType = (typeof TRACK_TYPES)[number];

export const TRACK_TYPE_LABELS: Record<TrackType, string> = {
  dirt_oval: "Dirt Oval",
  asphalt: "Asphalt",
  road_course: "Road Course",
  backyard: "Backyard Track",
  other: "Other",
};

export const BRAND = {
  orange: "#FF5A1F",
  gold: "#FFC21A",
  red: "#E11D2A",
  green: "#23D18B",
  blue: "#2D7FF9",
};

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 160);
}

/* ----------------------- Driver fuzzy matching ------------------------- */

/** Normalize a name for comparison: lowercase, strip punctuation, collapse spaces. */
export function normalizeName(name: string | null | undefined): string {
  if (!name) return "";
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Normalize a car number: uppercase, strip non-alphanumerics, drop leading zeros. */
export function normalizeCarNumber(num: string | null | undefined): string {
  if (!num) return "";
  const cleaned = num.toUpperCase().replace(/[^A-Z0-9]/g, "");
  // Drop leading zeros but keep a single zero / alpha suffix (e.g. 09 -> 9, 17D stays 17D).
  return cleaned.replace(/^0+(?=\d)/, "");
}

/** Levenshtein distance for short strings (driver names). */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = new Array(b.length + 1).fill(0).map((_, i) => i);
  for (let i = 0; i < a.length; i++) {
    let cur = [i + 1];
    for (let j = 0; j < b.length; j++) {
      const cost = a[i] === b[j] ? 0 : 1;
      cur.push(Math.min(prev[j + 1] + 1, cur[j] + 1, prev[j] + cost));
    }
    for (let k = 0; k <= b.length; k++) prev[k] = cur[k];
  }
  return prev[b.length];
}

export type MatchConfidence = "exact" | "likely" | "uncertain" | "none";

export interface MatchCandidate {
  driverId: number;
  name: string;
  carNumber: string | null;
  score: number; // 0..1, higher is better
}

/**
 * Score a result row (name + car number) against a candidate driver.
 * Returns 0..1. Car-number exact match is a strong signal; name similarity refines it.
 */
export function scoreDriverMatch(
  row: { name?: string | null; carNumber?: string | null },
  driver: { name: string; carNumber?: string | null },
): number {
  const rn = normalizeName(row.name);
  const dn = normalizeName(driver.name);
  const rc = normalizeCarNumber(row.carNumber);
  const dc = normalizeCarNumber(driver.carNumber);

  let nameScore = 0;
  if (rn && dn) {
    if (rn === dn) nameScore = 1;
    else {
      const dist = levenshtein(rn, dn);
      const maxLen = Math.max(rn.length, dn.length);
      nameScore = maxLen ? Math.max(0, 1 - dist / maxLen) : 0;
    }
  }
  const carMatch = rc && dc ? (rc === dc ? 1 : 0) : 0;

  // Weighting: name 0.6, car number 0.4. Exact both => 1.0.
  if (rc && dc) {
    return nameScore * 0.6 + carMatch * 0.4;
  }
  // No car number to compare — rely on name only, capped slightly lower.
  return nameScore * 0.85;
}

export function confidenceFromScore(score: number): MatchConfidence {
  if (score >= 0.95) return "exact";
  if (score >= 0.72) return "likely";
  if (score >= 0.45) return "uncertain";
  return "none";
}
