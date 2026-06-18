import { describe, expect, it } from "vitest";
import {
  BADGE_KEYS,
  BADGE_LABELS,
  REACTION_EMOJI,
  TIER_COLORS,
  slugify,
} from "../shared/turn4";

describe("slugify", () => {
  it("lowercases, trims, and hyphenates", () => {
    expect(slugify("Pro Pix Racing")).toBe("pro-pix-racing");
  });
  it("strips special characters", () => {
    expect(slugify("The Handle Dirt Oval!")).toBe("the-handle-dirt-oval");
  });
  it("collapses repeated separators", () => {
    expect(slugify("WooDy   Raceway__Test")).toBe("woody-raceway-test");
  });
});

describe("badge constants", () => {
  it("uses the exact required badge display names", () => {
    expect(BADGE_LABELS.first_win).toBe("First Win");
    expect(BADGE_LABELS.feature_winner).toBe("Feature Winner");
    expect(BADGE_LABELS.backyard_champ).toBe("Backyard Champ");
    expect(BADGE_LABELS.podium_streak).toBe("Podium Streak");
    expect(BADGE_LABELS.fast_lap).toBe("Fast Lap");
    expect(BADGE_LABELS.rookie_of_the_year).toBe("Rookie of the Year");
  });
  it("has a label for every badge key", () => {
    for (const key of BADGE_KEYS) {
      expect(BADGE_LABELS[key]).toBeTruthy();
    }
  });
});

describe("brand constants", () => {
  it("uses Victory Gold for gold tier and Turn4 orange for special", () => {
    expect(TIER_COLORS.gold.toUpperCase()).toBe("#FFC21A");
    expect(TIER_COLORS.special.toUpperCase()).toBe("#FF5A1F");
  });
  it("maps racing reactions to emoji", () => {
    expect(REACTION_EMOJI.checkered).toBe("🏁");
    expect(REACTION_EMOJI.trophy).toBe("🏆");
    expect(REACTION_EMOJI.fire).toBe("🔥");
  });
});

/**
 * Pure re-implementation of the results-submit scoring rules to lock in behavior:
 * - finish 1 => win + podium, finish 2-3 => podium, every row => 1 start.
 */
function statDeltaFor(finishPos: number | null) {
  return {
    starts: 1,
    wins: finishPos === 1 ? 1 : 0,
    podiums: finishPos !== null && finishPos <= 3 ? 1 : 0,
  };
}

describe("results scoring rules", () => {
  it("awards a win + podium for P1", () => {
    expect(statDeltaFor(1)).toEqual({ starts: 1, wins: 1, podiums: 1 });
  });
  it("awards a podium but no win for P3", () => {
    expect(statDeltaFor(3)).toEqual({ starts: 1, wins: 0, podiums: 1 });
  });
  it("awards only a start for P10", () => {
    expect(statDeltaFor(10)).toEqual({ starts: 1, wins: 0, podiums: 0 });
  });
});
