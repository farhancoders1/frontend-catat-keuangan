import { describe, expect, it } from "vitest";
import { formatCompact, formatDate, formatRupiah, formatSigned } from "./format";

describe("format", () => {
  it("formatRupiah memakai pemisah titik", () => {
    expect(formatRupiah(1250000)).toBe("Rp 1.250.000");
    expect(formatRupiah("45000.00")).toBe("Rp 45.000");
  });

  it("formatSigned memberi tanda sesuai tipe", () => {
    expect(formatSigned("5000", "INCOME")).toBe("+Rp 5.000");
    expect(formatSigned("5000", "EXPENSE")).toBe("\u2212Rp 5.000");
    expect(formatSigned("5000", "TRANSFER")).toBe("Rp 5.000");
  });

  it("formatCompact meringkas angka besar", () => {
    expect(formatCompact(1200000)).toContain("jt");
  });

  it("formatDate memakai bulan singkat Indonesia", () => {
    expect(formatDate("2026-12-17")).toBe("17 Des 2026");
  });
});
