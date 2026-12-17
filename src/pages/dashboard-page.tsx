import { useState } from "react";
import { PeriodPicker } from "@/components/ui/period-picker";
import { makePeriod, trendInterval } from "@/lib/period";
import { Link } from "react-router-dom";
import { Cell, Pie, PieChart, ResponsiveContainer, Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { TransactionItem } from "@/features/transactions/transaction-item";
import { useQuickAdd } from "@/features/transactions/quick-add";
import { Button } from "@/components/ui/button";
import { parseISO } from "date-fns";
import { formatCompact, formatDate, formatMonth, formatRupiah } from "@/lib/format";
import { useBudgets, useByCategory, useSummary, useTransactions, useTrend, useWallets } from "@/lib/queries";
import { Receipt } from "lucide-react";

const statusBadge = { SAFE: ["success", "Aman"], WARNING: ["warning", "Hampir habis"], OVER: ["danger", "Melebihi"] } as const;

export function DashboardPage() {
  const [period, setPeriod] = useState(() => makePeriod("this-month"));
  const { from, to } = period;
  const interval = trendInterval(period);
  const quick = useQuickAdd();

  const wallets = useWallets();
  const summary = useSummary(from, to);
  const byCat = useByCategory(from, to);
  const trend = useTrend(from, to, interval);
  const budgets = useBudgets(to.slice(0, 7));
  const recent = useTransactions({ page: 1, limit: 5 });

  const totalBalance = (wallets.data ?? []).reduce((s, w) => s + Number(w.balance), 0);
  const loading = summary.isLoading || wallets.isLoading;

  return (
    <>
      <PageHeader title="Dashboard" description={`${formatDate(from)} – ${formatDate(to)}`} action={<PeriodPicker value={period} onChange={setPeriod} />} />
      {wallets.data?.length === 0 && (
        <div role="status" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary-100 bg-primary-50 p-4 text-sm">
          <span>Selamat datang! Mulai dengan membuat dompet pertama (mis. Tunai atau rekening bank).</span>
          <Link to="/wallets"><Button size="sm">Buat dompet</Button></Link>
        </div>
      )}
      <section aria-label="Ringkasan" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {loading ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[88px] rounded-xl" />) : (
          <>
            <StatCard label="Total saldo" value={totalBalance} />
            <StatCard label="Pemasukan" value={summary.data?.income ?? 0} tone="income" signed="INCOME" />
            <StatCard label="Pengeluaran" value={summary.data?.expense ?? 0} tone="expense" signed="EXPENSE" />
            <StatCard label="Selisih" value={summary.data?.net ?? 0} />
          </>
        )}
      </section>

      <div className="mt-4 grid gap-4 md:mt-6 md:gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle>Pengeluaran per kategori</CardTitle>
          {byCat.data && byCat.data.length > 0 ? (
            <div className="mt-4 flex flex-col items-center gap-4">
              <div className="h-44 w-44 shrink-0" role="img" aria-label="Diagram donat pengeluaran per kategori">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={byCat.data.map((r) => ({ ...r, value: Number(r.amount) }))} dataKey="value" innerRadius={50} outerRadius={80} paddingAngle={2}>
                      {byCat.data.map((r) => <Cell key={r.categoryId ?? r.name} fill={r.color} />)}
                    </Pie>
                    <Tooltip formatter={(v) => formatRupiah(Number(v))} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="w-full space-y-2 text-sm">
                {byCat.data.slice(0, 6).map((r) => (
                  <li key={r.categoryId ?? r.name} className="flex items-center gap-2">
                    <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: r.color }} aria-hidden="true" />
                    <span className="flex-1 truncate">{r.name}</span>
                    <span className="money text-slate-600">{formatRupiah(r.amount)}</span>
                    <span className="w-12 text-right text-slate-600">{r.percent}%</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : <EmptyState icon={Receipt} title="Belum ada pengeluaran" description="Pengeluaran bulan ini akan muncul di sini." />}
        </Card>

        <Card>
          <CardTitle>Tren {interval === "day" ? "harian" : "bulanan"}</CardTitle>
          {trend.data && trend.data.length > 0 ? (
            <div className="mt-4 h-52" role="img" aria-label="Grafik batang pemasukan dan pengeluaran harian">
              <ResponsiveContainer>
                <BarChart data={trend.data.map((p) => ({ tgl: interval === "day" ? p.date.slice(8) : p.date.slice(0, 7), Pemasukan: Number(p.income), Pengeluaran: Number(p.expense) }))}>
                  <CartesianGrid stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="tgl" tick={{ fontSize: 12, fill: "#64748b" }} />
                  <YAxis tickFormatter={(v) => formatCompact(Number(v))} tick={{ fontSize: 12, fill: "#64748b" }} width={64} />
                  <Tooltip formatter={(v) => formatRupiah(Number(v))} />
                  <Bar dataKey="Pemasukan" fill="#059669" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Pengeluaran" fill="#e11d48" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState icon={Receipt} title="Belum ada data" description="Belum ada transaksi di bulan ini." />}
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <CardTitle>Anggaran {formatMonth(parseISO(to))}</CardTitle>
            <Link to="/budgets" className="text-sm font-medium text-primary-600 hover:underline">Kelola</Link>
          </div>
          {budgets.data && budgets.data.length > 0 ? (
            <ul className="mt-4 space-y-4">
              {budgets.data.map((b) => {
                const [tone, text] = statusBadge[b.status];
                return (
                  <li key={b.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium">{b.category.name}</span>
                      <Badge tone={tone}>{text}</Badge>
                    </div>
                    <ProgressBar percent={b.percent} label={`Anggaran ${b.category.name}`} />
                    <p className="money text-xs text-slate-600">{formatRupiah(b.spent)} dari {formatRupiah(b.limit)} · sisa {formatRupiah(b.remaining)}</p>
                  </li>
                );
              })}
            </ul>
          ) : <EmptyState icon={Receipt} title="Belum ada anggaran" description="Atur batas pengeluaran per kategori agar tetap terkendali." action={<Link to="/budgets"><Button variant="secondary">Atur anggaran</Button></Link>} />}
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <CardTitle>Transaksi terbaru</CardTitle>
            <Link to="/transactions" className="text-sm font-medium text-primary-600 hover:underline">Lihat semua</Link>
          </div>
          {recent.data && recent.data.data.length > 0 ? (
            <ul className="mt-2 divide-y divide-slate-100">{recent.data.data.map((t) => <TransactionItem key={t.id} tx={t} />)}</ul>
          ) : <EmptyState icon={Receipt} title="Belum ada transaksi" description="Catat transaksi pertama Anda." action={<Button onClick={quick.open}>Catat transaksi</Button>} />}
        </Card>
      </div>
    </>
  );
}
