import type { QueryClient } from "@tanstack/react-query";

/** Segarkan semua data yang bergantung pada transaksi. */
export const invalidateMoney = (qc: QueryClient) =>
  Promise.all(["transactions", "wallets", "summary", "by-category", "trend", "budgets"].map((k) => qc.invalidateQueries({ queryKey: [k] })));
