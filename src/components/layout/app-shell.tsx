import { LogOut, MoreHorizontal, Plus } from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "@/features/auth/auth-context";
import { QuickAddProvider, useQuickAdd } from "@/features/transactions/quick-add";
import { cn } from "@/lib/cn";
import { Button } from "../ui/button";
import { moreNav, primaryNav, type NavItem } from "./nav";

const linkCls = ({ isActive }: { isActive: boolean }) =>
  cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
    isActive ? "bg-primary-50 text-primary-700" : "text-slate-700 hover:bg-slate-100");

function Sidebar() {
  const { user, logout } = useAuth();
  const quick = useQuickAdd();
  const Item = ({ to, label, icon: Icon }: NavItem) => (
    <NavLink to={to} end={to === "/"} className={linkCls}><Icon className="size-5" aria-hidden="true" />{label}</NavLink>
  );
  return (
    <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-slate-200 bg-white p-4 lg:flex">
      <div className="mb-6 flex items-center gap-2 px-2">
        <img src="/favicon.svg" alt="" className="size-8" />
        <span className="text-lg font-bold">Catat Keuangan</span>
      </div>
      <Button onClick={quick.open} className="mb-4"><Plus className="size-4" aria-hidden="true" />Tambah transaksi</Button>
      <nav aria-label="Navigasi utama" className="flex flex-1 flex-col gap-1">
        {primaryNav.map((n) => <Item key={n.to} {...n} />)}
        <hr className="my-2 border-slate-200" />
        {moreNav.map((n) => <Item key={n.to} {...n} />)}
      </nav>
      <div className="border-t border-slate-200 pt-3">
        <p className="truncate px-2 text-sm font-medium">{user?.name}</p>
        <p className="truncate px-2 text-xs text-slate-600">{user?.email}</p>
        <Button variant="ghost" size="sm" className="mt-2 w-full justify-start" onClick={logout}>
          <LogOut className="size-4" aria-hidden="true" />Keluar
        </Button>
      </div>
    </aside>
  );
}

function BottomNav() {
  const [more, setMore] = useState(false);
  const { logout } = useAuth();
  return (
    <>
      {more && (
        <div className="fixed inset-0 z-20 lg:hidden" onClick={() => setMore(false)}>
          <div role="menu" className="absolute right-3 bottom-20 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-md" onClick={(e) => e.stopPropagation()}>
            {moreNav.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} className={linkCls} onClick={() => setMore(false)}><Icon className="size-5" aria-hidden="true" />{label}</NavLink>
            ))}
            <button onClick={logout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100">
              <LogOut className="size-5" aria-hidden="true" />Keluar
            </button>
          </div>
        </div>
      )}
      <nav aria-label="Navigasi utama" className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {primaryNav.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === "/"}
            className={({ isActive }) => cn("flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium", isActive ? "text-primary-600" : "text-slate-600")}>
            <Icon className="size-5" aria-hidden="true" />{label}
          </NavLink>
        ))}
        <button onClick={() => setMore((v) => !v)} aria-expanded={more} className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium text-slate-600">
          <MoreHorizontal className="size-5" aria-hidden="true" />Lainnya
        </button>
      </nav>
    </>
  );
}

function Shell() {
  const quick = useQuickAdd();
  return (
    <div className="min-h-dvh">
      <a href="#konten" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2">Lewati ke konten</a>
      <Sidebar />
      <main id="konten" className="mx-auto max-w-7xl px-4 pt-4 pb-28 md:px-6 lg:ml-64 lg:px-8 lg:pb-10">
        <Outlet />
      </main>
      <BottomNav />
      <button onClick={quick.open} aria-label="Tambah transaksi"
        className="fixed right-4 bottom-20 z-30 flex size-14 items-center justify-center rounded-full bg-primary-600 text-white shadow-lg hover:bg-primary-700 lg:hidden">
        <Plus className="size-6" aria-hidden="true" />
      </button>
    </div>
  );
}

export function AppShell() {
  return <QuickAddProvider><Shell /></QuickAddProvider>;
}
