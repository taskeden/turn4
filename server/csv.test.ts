import { describe, expect, it } from "vitest";
import { parseCSV, rowsFromMatrix } from "../shared/csv";

describe("parseCSV", () => {
  it("parses simple comma rows", () => {
    expect(parseCSV("1,7,Nolan McKim,25,100")).toEqual([["1", "7", "Nolan McKim", "25", "100"]]);
  });
  it("handles quoted fields with commas", () => {
    expect(parseCSV('1,7,"McKim, Nolan",25,100')).toEqual([["1", "7", "McKim, Nolan", "25", "100"]]);
  });
  it("skips blank lines", () => {
    expect(parseCSV("1,7\n\n2,09").length).toBe(2);
  });
});

describe("rowsFromMatrix", () => {
  it("maps headered CSV by column name in any order", () => {
    const matrix = parseCSV("Driver,Car #,Pos,Points,Laps\nNolan McKim,7,1,100,25");
    const rows = rowsFromMatrix(matrix);
    expect(rows[0]).toEqual({
      finishPos: "1",
      carNumber: "7",
      driverName: "Nolan McKim",
      laps: "25",
      points: "100",
    });
  });

  it("falls back to Pos,Car#,Name,Laps,Points order without a header", () => {
    const matrix = parseCSV("1,7,Nolan McKim,25,100\n2,09,Ronald Lapine,25,90");
    const rows = rowsFromMatrix(matrix);
    expect(rows).toHaveLength(2);
    expect(rows[1].carNumber).toBe("09");
    expect(rows[1].driverName).toBe("Ronald Lapine");
    expect(rows[1].points).toBe("90");
  });

  it("returns an empty array for empty input", () => {
    expect(rowsFromMatrix([])).toEqual([]);
  });
});
