import { describe, expect, it } from "vitest";
import { netChangeText, percentChange } from "./reports";

describe("netChangeText", () => {
  it("states the change in rupees, so a negative previous net is not shown as a percent", () => {
    // -₹50 to +₹20 is a ₹70 swing: 7000 paise.
    expect(netChangeText(2000, -5000)).toBe("+₹70 vs previous period");
    expect(netChangeText(-5000, 2000)).toBe("−₹70 vs previous period");
    expect(netChangeText(12_345, 10_000)).toBe("+₹23.45 vs previous period");
  });

  it("says so when nothing changed", () => {
    expect(netChangeText(4000, 4000)).toBe("Same as the previous period");
    expect(netChangeText(0, 0)).toBe("Same as the previous period");
  });
});

describe("percentChange", () => {
  it("is null when the previous period is empty", () => {
    expect(percentChange(500, 0)).toBeNull();
  });

  it("rounds to whole percents, up and down", () => {
    expect(percentChange(150, 100)).toBe(50);
    expect(percentChange(50, 100)).toBe(-50);
    expect(percentChange(1, 3)).toBe(-67);
    expect(percentChange(100, 100)).toBe(0);
    // A tiny drop rounds to 0, never to -0.
    expect(percentChange(999, 1000)).toBe(0);
  });

  it("keeps its meaning when the previous net was negative", () => {
    // Net improved from -100 to -50: that is a +50% change.
    expect(percentChange(-50, -100)).toBe(50);
    expect(percentChange(-150, -100)).toBe(-50);
  });
});
