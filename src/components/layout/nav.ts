import { BarChart3, FileSpreadsheet, FolderTree, LayoutDashboard, PiggyBank, Receipt, Settings, Wallet, type LucideIcon } from "lucide-react";

export interface NavItem { to: string; label: string; icon: LucideIcon }

export const primaryNav: NavItem[] = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/transactions", label: "Transaksi", icon: Receipt },
  { to: "/budgets", label: "Anggaran", icon: PiggyBank },
  { to: "/reports", label: "Laporan", icon: BarChart3 },
];

export const moreNav: NavItem[] = [
  { to: "/wallets", label: "Dompet", icon: Wallet },
  { to: "/categories", label: "Kategori", icon: FolderTree },
  { to: "/import-export", label: "Impor/Ekspor", icon: FileSpreadsheet },
  { to: "/settings", label: "Pengaturan", icon: Settings },
];
