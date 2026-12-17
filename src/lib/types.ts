export type TransactionType = "INCOME" | "EXPENSE" | "TRANSFER";
export type CategoryType = "INCOME" | "EXPENSE";
export type WalletType = "CASH" | "BANK" | "EWALLET" | "OTHER";

export interface User { id: string; email: string; name: string }

export interface Wallet {
  id: string; name: string; type: WalletType; color: string | null;
  initialBalance: string; balance: string; archivedAt: string | null;
}

export interface Category {
  id: string; name: string; type: CategoryType; color: string | null; icon: string | null;
}

export interface Transaction {
  id: string; type: TransactionType; amount: string; date: string; note: string | null;
  walletId: string; toWalletId: string | null; categoryId: string | null;
  category: (Pick<Category, "id" | "name" | "color" | "icon"> & { type: CategoryType }) | null;
  wallet: { id: string; name: string };
  toWallet: { id: string; name: string } | null;
}

export interface Paginated<T> {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export interface Summary { income: string; expense: string; net: string; transactionCount: number }
export interface CategoryReportRow {
  categoryId: string | null; name: string; color: string; icon: string | null;
  amount: string; count: number; percent: number;
}
export interface TrendPoint { date: string; income: string; expense: string }

export interface BudgetRow {
  id: string; categoryId: string; limit: string; spent: string; remaining: string; percent: number;
  status: "SAFE" | "WARNING" | "OVER";
  category: { id: string; name: string; color: string | null; icon: string | null };
}
