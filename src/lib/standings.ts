/**
 * Points & standings calculation — the engine `~/turn4` was missing.
 * Pure & provider-agnostic (same approach as driver-match.ts): callers pass in
 * result rows and receive computed standings, so this is unit-testable and not
 * coupled to Prisma/Supabase. A server action persists the output into
 * `points_standings` (fields: points, wins, top_fives, starts, position).
 *
 * Two responsibilities:
 *   1. pointsForPosition() — assign points from a points_structure (or default).
 *   2. computeStandings()  — aggregate result rows into ranked driver standings.
 *
 * NOTE (schema drift): the Prisma PointsStanding model and the live Supabase
 * `points_standings` table have diverged (the DB has extra columns: points_total,
 * tenant_id, events_started, top5s, etc.). Reconcile prisma/schema.prisma with the
 * DB before wiring the persistence layer. This module only computes — it doesn't write.
 */

/** Position -> points. The Handle's actual feature scale (from the Manus export). */
export const DEFAULT_POINTS_STRUCTURE: Record<number, number> = {
  1: 35, 2: 32, 3: 29, 4: 26, 5: 23, 6: 20, 7: 18, 8: 16,
  9: 14, 10: 12, 11: 10, 12: 9, 13: 8, 14: 7, 15: 6,
};

/** Points awarded for finishing in `position`, using the given structure (default = The Handle scale). */
export function pointsForPosition(
  position: number | null | undefined,
  structure: Record<number, number> = DEFAULT_POINTS_STRUCTURE,
): number {
  if (position == null || position < 1) return 0;
  if (structure[position] != null) return structure[position];
  // Beyond the table: 1 point floor for a start that finished.
  return 1;
}

export interface ResultRow {
  driverId: string;
  finishingPosition: number | null;
  /** If already stored on the result (points_earned), it wins over the structure. */
  pointsEarned?: number | null;
}

export interface DriverStanding {
  driverId: string;
  points: number;
  wins: number;
  top_fives: number;
  starts: number;
  position: number; // 1-based rank within this standing
}

/**
 * Aggregate result rows into ranked standings (one row per driver).
 * Points come from `pointsEarned` when present, else from the structure.
 * Ranked by points desc, then wins desc, then most top-fives — ties share the
 * sort order but get distinct sequential positions (deterministic).
 */
export function computeStandings(
  results: ResultRow[],
  structure: Record<number, number> = DEFAULT_POINTS_STRUCTURE,
): DriverStanding[] {
  const byDriver = new Map<string, DriverStanding>();

  for (const r of results) {
    const s =
      byDriver.get(r.driverId) ??
      { driverId: r.driverId, points: 0, wins: 0, top_fives: 0, starts: 0, position: 0 };
    const pts = r.pointsEarned != null ? r.pointsEarned : pointsForPosition(r.finishingPosition, structure);
    s.points += pts;
    s.starts += 1;
    if (r.finishingPosition === 1) s.wins += 1;
    if (r.finishingPosition != null && r.finishingPosition <= 5) s.top_fives += 1;
    byDriver.set(r.driverId, s);
  }

  const ranked = [...byDriver.values()].sort(
    (a, b) => b.points - a.points || b.wins - a.wins || b.top_fives - a.top_fives,
  );
  ranked.forEach((s, i) => (s.position = i + 1));
  return ranked;
}
