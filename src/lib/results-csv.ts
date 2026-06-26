/**
 * Results CSV import core — parse + header-detection + row mapping.
 * Ported from the production turn4-live implementation (turn4-live/shared/csv.ts).
 * Pure & provider-agnostic, like driver-match.ts and standings.ts: it turns pasted
 * or uploaded CSV text into typed rows ready to feed rankDriverMatches() (for driver
 * linking) and computeStandings() (for points). A server action handles persistence.
 */

/** Raw string cells for one result row, as read from the CSV. */
export interface RawResultRow {
  finishPos: string;
  carNumber: string;
  driverName: string;
  laps: string;
  points: string;
}

/** Coerced row ready for matching + standings (numbers parsed, blanks -> null). */
export interface ParsedResultRow {
  finishingPosition: number | null;
  carNumber: string | null;
  driverName: string | null;
  laps: number | null;
  pointsEarned: number | null;
}

/** Minimal CSV parser handling quoted fields. Proven in production — kept verbatim. */
export function parseCSV(text: string): string[][] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  return lines.map((line) => {
    const out: string[] = [];
    let cur = "";
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') inQ = !inQ;
      else if (c === "," && !inQ) {
        out.push(cur.trim());
        cur = "";
      } else cur += c;
    }
    out.push(cur.trim());
    return out;
  });
}

/** Maps a parsed matrix to raw result rows, detecting a header row when present. */
export function rowsFromMatrix(matrix: string[][]): RawResultRow[] {
  if (matrix.length === 0) return [];
  const header = matrix[0].map((h) => h.toLowerCase());
  const hasHeader = header.some((h) => /pos|car|driver|name|lap|point|pts|finish/.test(h));
  const idx = {
    pos: header.findIndex((h) => /pos|finish/.test(h)),
    car: header.findIndex((h) => /car|num|#/.test(h)),
    name: header.findIndex((h) => /driver|name/.test(h)),
    laps: header.findIndex((h) => /lap/.test(h)),
    pts: header.findIndex((h) => /point|pts/.test(h)),
  };
  const body = hasHeader ? matrix.slice(1) : matrix;
  return body.map((cols) => {
    if (hasHeader) {
      return {
        finishPos: idx.pos >= 0 ? cols[idx.pos] ?? "" : "",
        carNumber: idx.car >= 0 ? cols[idx.car] ?? "" : "",
        driverName: idx.name >= 0 ? cols[idx.name] ?? "" : "",
        laps: idx.laps >= 0 ? cols[idx.laps] ?? "" : "",
        points: idx.pts >= 0 ? cols[idx.pts] ?? "" : "",
      };
    }
    return {
      finishPos: cols[0] ?? "",
      carNumber: cols[1] ?? "",
      driverName: cols[2] ?? "",
      laps: cols[3] ?? "",
      points: cols[4] ?? "",
    };
  });
}

const toIntOrNull = (s: string): number | null => {
  const n = parseInt((s ?? "").replace(/[^0-9-]/g, ""), 10);
  return Number.isFinite(n) ? n : null;
};
const trimOrNull = (s: string): string | null => {
  const v = (s ?? "").trim();
  return v.length ? v : null;
};

/** Coerce a raw row into typed values for matching + standings. */
export function coerceRow(raw: RawResultRow): ParsedResultRow {
  return {
    finishingPosition: toIntOrNull(raw.finishPos),
    carNumber: trimOrNull(raw.carNumber),
    driverName: trimOrNull(raw.driverName),
    laps: toIntOrNull(raw.laps),
    pointsEarned: toIntOrNull(raw.points),
  };
}

/** One-shot: CSV text -> typed rows ready for rankDriverMatches() + computeStandings(). */
export function parseResultsCSV(text: string): ParsedResultRow[] {
  return rowsFromMatrix(parseCSV(text)).map(coerceRow);
}
