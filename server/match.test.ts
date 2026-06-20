import { describe, expect, it } from "vitest";
import {
  confidenceFromScore,
  normalizeCarNumber,
  normalizeName,
  scoreDriverMatch,
} from "../shared/turn4";

describe("name/number normalization", () => {
  it("normalizes names", () => {
    expect(normalizeName("Nolan McKim")).toBe("nolan mckim");
    expect(normalizeName("  T.J.  O'Brien ")).toBe("tj obrien");
    expect(normalizeName(null)).toBe("");
  });
  it("normalizes car numbers (drops leading zeros, keeps alpha suffix)", () => {
    expect(normalizeCarNumber("09")).toBe("9");
    expect(normalizeCarNumber("17D")).toBe("17D");
    expect(normalizeCarNumber("#7")).toBe("7");
    expect(normalizeCarNumber("00")).toBe("0");
  });
});

describe("scoreDriverMatch", () => {
  it("scores exact name + car number as 1.0", () => {
    const s = scoreDriverMatch({ name: "Nolan McKim", carNumber: "7" }, { name: "Nolan McKim", carNumber: "07" });
    expect(s).toBeCloseTo(1, 5);
    expect(confidenceFromScore(s)).toBe("exact");
  });
  it("treats matching number + close name as likely", () => {
    const s = scoreDriverMatch({ name: "Nolan Mckim", carNumber: "7" }, { name: "Nolan McKim", carNumber: "7" });
    expect(confidenceFromScore(s)).toBe("exact");
  });
  it("flags a different person as none/uncertain", () => {
    const s = scoreDriverMatch({ name: "Bob Smith", carNumber: "42" }, { name: "Nolan McKim", carNumber: "7" });
    expect(["none", "uncertain"]).toContain(confidenceFromScore(s));
  });
  it("name-only match is capped below exact", () => {
    const s = scoreDriverMatch({ name: "Nolan McKim" }, { name: "Nolan McKim", carNumber: "7" });
    expect(s).toBeLessThan(0.95);
    expect(s).toBeGreaterThan(0.72);
  });
});
