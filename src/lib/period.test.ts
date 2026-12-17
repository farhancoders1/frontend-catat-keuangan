import { describe, expect, it } from "vitest";
import { makePeriod, trendInterval } from "./period";

const now = new Date(2026, 11, 17); // 17 Des 2026

describe("period", () => {
  it("bulan ini & bulan lalu", () => {
    expect(makePeriod("this-month", undefined, now)).toMatchObject({ from: "2026-12-01", to: "2026-12-31" });
    expect(makePeriod("last-month", undefined, now)).toMatchObject({ from: "2026-11-01", to: "2026-11-30" });
  });
  it("3 bulan & tahun ini", () => {
    expect(makePeriod("3-months", undefined, now)).toMatchObject({ from: "2026-10-01", to: "2026-12-31" });
    expect(makePeriod("this-year", undefined, now)).toMatchObject({ from: "2026-01-01", to: "2026-12-31" });
  });
  it("interval tren", () => {
    expect(trendInterval(makePeriod("this-month", undefined, now))).toBe("day");
    expect(trendInterval(makePeriod("this-year", undefined, now))).toBe("month");
  });
});
