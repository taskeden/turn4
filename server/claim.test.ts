import { describe, expect, it } from "vitest";
import { normalizeCarNumber, normalizeName } from "../shared/turn4";

/**
 * Mirrors the relink decision used in finalizeResultClaim: a result row should move
 * to the claimant when it matches the source driver id, or (for text rows) the
 * claimed name (and car number if present).
 */
function shouldRelink(
  row: { driverId: number | null; driverName: string | null; carNumber: string | null },
  claim: { sourceDriverId: number | null; claimName: string; claimCarNumber: string | null },
): boolean {
  if (claim.sourceDriverId && row.driverId === claim.sourceDriverId) return true;
  const cn = normalizeName(claim.claimName);
  const cc = normalizeCarNumber(claim.claimCarNumber);
  const nameMatch = !!cn && normalizeName(row.driverName) === cn;
  const carOk = !cc || normalizeCarNumber(row.carNumber) === cc;
  return nameMatch && carOk;
}

/** Mirrors recomputeDriverStats aggregation. */
function recompute(rows: { finishPos: number | null; points: number | null }[]) {
  let wins = 0, podiums = 0, starts = 0, points = 0;
  for (const r of rows) {
    starts += 1;
    points += r.points ?? 0;
    if (r.finishPos === 1) wins += 1;
    if (r.finishPos !== null && r.finishPos <= 3) podiums += 1;
  }
  return { wins, podiums, starts, points };
}

describe("claim relink decision", () => {
  const claim = { sourceDriverId: 555, claimName: "Eric Peek", claimCarNumber: "11" };

  it("relinks rows pointing at the source driver", () => {
    expect(shouldRelink({ driverId: 555, driverName: "Eric Peek", carNumber: "11" }, claim)).toBe(true);
  });
  it("relinks text rows matching name + car", () => {
    expect(shouldRelink({ driverId: null, driverName: "Eric Peek", carNumber: "011" }, claim)).toBe(true);
  });
  it("does not relink a different racer", () => {
    expect(shouldRelink({ driverId: 999, driverName: "Mad Mike", carNumber: "28" }, claim)).toBe(false);
  });
  it("does not relink same name but different car number", () => {
    expect(shouldRelink({ driverId: null, driverName: "Eric Peek", carNumber: "99" }, claim)).toBe(false);
  });
});

describe("stat recompute after claim", () => {
  it("aggregates wins/podiums/starts/points from linked rows", () => {
    const stats = recompute([
      { finishPos: 1, points: 100 },
      { finishPos: 2, points: 90 },
      { finishPos: 5, points: 60 },
    ]);
    expect(stats).toEqual({ wins: 1, podiums: 2, starts: 3, points: 250 });
  });
  it("handles a driver with no podiums", () => {
    const stats = recompute([
      { finishPos: 8, points: 40 },
      { finishPos: 12, points: 20 },
    ]);
    expect(stats).toEqual({ wins: 0, podiums: 0, starts: 2, points: 60 });
  });
});
