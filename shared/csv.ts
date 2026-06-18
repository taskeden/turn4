/** Shared CSV helpers for results import (used by client + tested on server). */

export type ResultRow = {
  finishPos: string;
  carNumber: string;
  driverName: string;
  laps: string;
  points: string;
};

/** Minimal CSV parser handling quoted fields. */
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

/** Maps a parsed matrix to result rows, detecting a header row when present. */
export function rowsFromMatrix(matrix: string[][]): ResultRow[] {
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
