import { describe, expect, it } from "vitest";

/**
 * Pure re-implementation of the standings aggregation rule to lock in behavior:
 * - points sum per driver across all sessions
 * - wins = count of finishPos === 1
 * - starts = count of result rows
 * - ordered by points desc
 */
type ResultRow = { driverName: string; finishPos: number | null; points: number | null };

function aggregateStandings(rows: ResultRow[]) {
  const map = new Map<string, { driver: string; points: number; wins: number; starts: number }>();
  for (const r of rows) {
    const cur = map.get(r.driverName) ?? { driver: r.driverName, points: 0, wins: 0, starts: 0 };
    cur.points += r.points ?? 0;
    cur.starts += 1;
    if (r.finishPos === 1) cur.wins += 1;
    map.set(r.driverName, cur);
  }
  return Array.from(map.values()).sort((a, b) => b.points - a.points);
}

describe("standings aggregation", () => {
  it("sums points across multiple sessions per driver", () => {
    const rows: ResultRow[] = [
      { driverName: "Nolan", finishPos: 1, points: 100 },
      { driverName: "Nolan", finishPos: 2, points: 90 },
      { driverName: "Ronald", finishPos: 2, points: 90 },
      { driverName: "Ronald", finishPos: 1, points: 100 },
    ];
    const standings = aggregateStandings(rows);
    expect(standings).toHaveLength(2);
    // Both have 190; order is stable but totals must be correct.
    expect(standings.every((s) => s.points === 190)).toBe(true);
    expect(standings.every((s) => s.starts === 2)).toBe(true);
    expect(standings.every((s) => s.wins === 1)).toBe(true);
  });

  it("orders by total points descending", () => {
    const rows: ResultRow[] = [
      { driverName: "A", finishPos: 3, points: 50 },
      { driverName: "B", finishPos: 1, points: 100 },
      { driverName: "C", finishPos: 2, points: 75 },
    ];
    const standings = aggregateStandings(rows);
    expect(standings.map((s) => s.driver)).toEqual(["B", "C", "A"]);
  });

  it("counts wins only for P1", () => {
    const rows: ResultRow[] = [
      { driverName: "A", finishPos: 1, points: 100 },
      { driverName: "A", finishPos: 1, points: 100 },
      { driverName: "A", finishPos: 4, points: 60 },
    ];
    const standings = aggregateStandings(rows);
    expect(standings[0].wins).toBe(2);
    expect(standings[0].starts).toBe(3);
    expect(standings[0].points).toBe(260);
  });
});
