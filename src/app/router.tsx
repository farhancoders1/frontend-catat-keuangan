import { createBrowserRouter } from "react-router-dom";
import { AppShell } from "@/components/layout/app-shell";
import { ProtectedRoute, PublicOnlyRoute } from "@/features/auth/protected-route";
import { LoginPage, RegisterPage } from "@/pages/auth-pages";
import { BudgetsPage } from "@/pages/budgets-page";
import { CategoriesPage } from "@/pages/categories-page";
import { ImportExportPage, NotFoundPage, ReportsPage, SettingsPage } from "@/pages/placeholder-pages";
import { TransactionsPage } from "@/pages/transactions-page";
import { WalletsPage } from "@/pages/wallets-page";

export const router = createBrowserRouter([
  { element: <PublicOnlyRoute />, children: [
    { path: "/login", element: <LoginPage /> },
    { path: "/register", element: <RegisterPage /> },
  ] },
  { element: <ProtectedRoute />, children: [
    { element: <AppShell />, children: [
      { path: "/", lazy: async () => ({ Component: (await import("@/pages/dashboard-page")).DashboardPage }) },
      { path: "/transactions", element: <TransactionsPage /> },
      { path: "/wallets", element: <WalletsPage /> },
      { path: "/categories", element: <CategoriesPage /> },
      { path: "/budgets", element: <BudgetsPage /> },
      { path: "/reports", element: <ReportsPage /> },
      { path: "/import-export", element: <ImportExportPage /> },
      { path: "/settings", element: <SettingsPage /> },
    ] },
  ] },
  { path: "*", element: <NotFoundPage /> },
]);
