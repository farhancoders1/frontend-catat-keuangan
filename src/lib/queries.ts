import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { get, qs } from "./api";
import type { BudgetRow, Category, CategoryReportRow, Paginated, Summary, Transaction, TrendPoint, Wallet } from "./types";

export const useWallets = () =>
  useQuery({ queryKey: ["wallets"], queryFn: async () => (await get<{ data: Wallet[] }>("/wallets")).data });

export const useCategories = () =>
  useQuery({ queryKey: ["categories"], queryFn: async () => (await get<{ data: Category[] }>("/categories")).data });

export const useSummary = (from: string, to: string) =>
  useQuery({ queryKey: ["summary", from, to], queryFn: async () => (await get<{ data: Summary }>(`/reports/summary${qs({ from, to })}`)).data });

export const useByCategory = (from: string, to: string, type: "EXPENSE" | "INCOME" = "EXPENSE") =>
  useQuery({ queryKey: ["by-category", from, to, type], queryFn: async () => (await get<{ data: CategoryReportRow[] }>(`/reports/by-category${qs({ from, to, type })}`)).data });

export const useTrend = (from: string, to: string, interval: "day" | "month" = "day") =>
  useQuery({ queryKey: ["trend", from, to, interval], queryFn: async () => (await get<{ data: TrendPoint[] }>(`/reports/trend${qs({ from, to, interval })}`)).data });

export const useBudgets = (month: string) =>
  useQuery({ queryKey: ["budgets", month], queryFn: async () => (await get<{ data: BudgetRow[] }>(`/budgets${qs({ month })}`)).data });

export interface TxFilters { page: number; limit: number; type?: string; q?: string; from?: string; to?: string; categoryId?: string; walletId?: string; sort?: string }

export const useTransactions = (f: TxFilters) =>
  useQuery({
    queryKey: ["transactions", f],
    queryFn: () => get<Paginated<Transaction>>(`/transactions${qs({ ...f })}`),
    placeholderData: keepPreviousData,
  });
