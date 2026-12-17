import { endOfMonth, endOfYear, startOfMonth, startOfYear, subMonths, differenceInCalendarDays, parseISO } from "date-fns";
import { toISODate } from "./format";

export type PeriodKey = "this-month" | "last-month" | "3-months" | "this-year" | "custom";
export interface Period { key: PeriodKey; from: string; to: string }

export const PERIOD_LABELS: Record<PeriodKey, string> = {
  "this-month": "Bulan ini",
  "last-month": "Bulan lalu",
  "3-months": "3 bulan terakhir",
  "this-year": "Tahun ini",
  custom: "Kustom",
};

export function makePeriod(key: PeriodKey, custom?: { from: string; to: string }, now = new Date()): Period {
  switch (key) {
    case "this-month": return { key, from: toISODate(startOfMonth(now)), to: toISODate(endOfMonth(now)) };
    case "last-month": { const d = subMonths(now, 1); return { key, from: toISODate(startOfMonth(d)), to: toISODate(endOfMonth(d)) }; }
    case "3-months": return { key, from: toISODate(startOfMonth(subMonths(now, 2))), to: toISODate(endOfMonth(now)) };
    case "this-year": return { key, from: toISODate(startOfYear(now)), to: toISODate(endOfYear(now)) };
    default: return { key: "custom", from: custom?.from ?? toISODate(startOfMonth(now)), to: custom?.to ?? toISODate(endOfMonth(now)) };
  }
}

/** Rentang panjang -> tren per bulan, pendek -> per hari. */
export const trendInterval = (p: Period) => (differenceInCalendarDays(parseISO(p.to), parseISO(p.from)) > 62 ? "month" : "day");
