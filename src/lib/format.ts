import { format, isToday, isYesterday, parseISO } from "date-fns";
import { id } from "date-fns/locale";

const idr = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});
const compact = new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 });

const toNumber = (v: string | number) => (typeof v === "number" ? v : Number(v));

/** 1250000 -> "Rp 1.250.000" */
export const formatRupiah = (v: string | number) => idr.format(toNumber(v)).replace(/\u00a0/g, " ");

/** Nominal bertanda: income "+Rp 5.000", expense "−Rp 5.000" (U+2212), transfer tanpa tanda. */
export function formatSigned(v: string | number, type: "INCOME" | "EXPENSE" | "TRANSFER") {
  const base = formatRupiah(Math.abs(toNumber(v)));
  return type === "INCOME" ? `+${base}` : type === "EXPENSE" ? `\u2212${base}` : base;
}

export const formatCompact = (v: string | number) => `Rp ${compact.format(toNumber(v))}`;

const asDate = (d: string | Date) => (typeof d === "string" ? parseISO(d.slice(0, 10)) : d);

/** "17 Des 2026" */
export const formatDate = (d: string | Date) => format(asDate(d), "d MMM yyyy", { locale: id });

/** "Hari ini", "Kemarin", atau tanggal penuh. */
export function formatDateRelative(d: string | Date) {
  const date = asDate(d);
  if (isToday(date)) return "Hari ini";
  if (isYesterday(date)) return "Kemarin";
  return formatDate(date);
}

/** "Desember 2026" */
export const formatMonth = (d: Date) => format(d, "LLLL yyyy", { locale: id });

export const toISODate = (d: Date) => format(d, "yyyy-MM-dd");
