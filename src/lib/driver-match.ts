/**
 * Driver fuzzy matching — ported from the production turn4-live implementation
 * (server reference: turn4-live/shared/turn4.ts). Pure & provider-agnostic: the
 * caller supplies candidate drivers (name + car number), so this works against
 * Prisma, Supabase, or an in-memory list without coupling to the data layer.
 *
 * In turn4, a driver's name = `${first_name} ${last_name}` and the car number
 * lives on the Entry (drivers have no carNumber), so compose the candidate from
 * a driver joined to its most recent entry before ranking.
 */

/** Normalize a name for comparison: lowercase, strip punctuation, collapse spaces. */
export function normalizeName(name: string | null | undefined): string {
  if (!name) return "";
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Normalize a car number: uppercase, strip non-alphanumerics, drop leading zeros (09 -> 9, 17D stays 17D). */
export function normalizeCarNumber(num: string | null | undefined): string {
  if (!num) return "";
  const cleaned = num.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return cleaned.replace(/^0+(?=\d)/, "");
}

/** Levenshtein distance for short strings (driver names). */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = new Array(b.length + 1).fill(0).map((_, i) => i);
  for (let i = 0; i < a.length; i++) {
    const cur = [i + 1];
    for (let j = 0; j < b.length; j++) {
      const cost = a[i] === b[j] ? 0 : 1;
      cur.push(Math.min(prev[j + 1] + 1, cur[j] + 1, prev[j] + cost));
    }
    for (let k = 0; k <= b.length; k++) prev[k] = cur[k];
  }
  return prev[b.length];
}

export type MatchConfidence = "exact" | "likely" | "uncertain" | "none";

export interface DriverCandidate {
  driverId: string;
  name: string;
  carNumber?: string | null;
}

export interface RankedMatch<T extends DriverCandidate = DriverCandidate> {
  candidate: T;
  score: number; // 0..1, higher is better
  confidence: MatchConfidence;
}

/**
 * Score a result row (name + car number) against a candidate driver.
 * Returns 0..1. Car-number exact match is a strong signal; name similarity refines it.
 * Weighting: name 0.6, car 0.4 when both car numbers present; name-only capped at 0.85.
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

  if (rc && dc) return nameScore * 0.6 + carMatch * 0.4;
  return nameScore * 0.85;
}

export function confidenceFromScore(score: number): MatchConfidence {
  if (score >= 0.95) return "exact";
  if (score >= 0.72) return "likely";
  if (score >= 0.45) return "uncertain";
  return "none";
}

/**
 * Rank candidate drivers against a result row, best-first, filtering out weak matches.
 * Mirrors turn4-live's rankDriverMatches (threshold 0.4).
 */
export function rankDriverMatches<T extends DriverCandidate>(
  row: { name?: string | null; carNumber?: string | null },
  candidates: T[],
  threshold = 0.4,
): RankedMatch<T>[] {
  return candidates
    .map((candidate) => {
      const score = scoreDriverMatch(row, { name: candidate.name, carNumber: candidate.carNumber });
      return { candidate, score, confidence: confidenceFromScore(score) };
    })
    .filter((m) => m.score > threshold)
    .sort((a, b) => b.score - a.score);
}
