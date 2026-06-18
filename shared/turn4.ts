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
