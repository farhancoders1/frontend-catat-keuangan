import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3, Download } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PeriodPicker } from "@/components/ui/period-picker";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { StatCard } from "@/components/ui/stat-card";
import { useToast } from "@/components/ui/toast";
import { download, qs } from "@/lib/api";
import { formatCompact, formatDate, formatRupiah } from "@/lib/format";
import { makePeriod, trendInterval } from "@/lib/period";
import { useByCategory, useSummary, useTrend } from "@/lib/queries";

export function ReportsPage() {
  const toast = useToast();
  const [period, setPeriod] = useState(() => makePeriod("this-month"));
  const [kind, setKind] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  const summary = useSummary(period.from, period.to);
  const byCat = useByCategory(period.from, period.to, kind);
  const interval = trendInterval(period);
  const trend = useTrend(period.from, period.to, interval);
  const rows = byCat.data ?? [];
  const total = rows.reduce((s, r) => s + Number(r.amount), 0);

  const exportXlsx = () =>
    download(`/export/transactions${qs({ format: "xlsx", from: period.from, to: period.to })}`, "laporan.xlsx")
      .catch((e) => toast(e instanceof Error ? e.message : "Gagal mengunduh.", { tone: "error" }));

  return (
    <>
      <PageHeader title="Laporan" description={`${formatDate(period.from)} – ${formatDate(period.to)}`}
        action={<Button variant="secondary" onClick={exportXlsx}><Download className="size-4" aria-hidden="true" />Ekspor XLSX</Button>} />
      <div className="mb-4"><PeriodPicker value={period} onChange={setPeriod} /></div>

      <section aria-label="Ringkasan" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Pemasukan" value={summary.data?.income ?? 0} tone="income" signed="INCOME" />
        <StatCard label="Pengeluaran" value={summary.data?.expense ?? 0} tone="expense" signed="EXPENSE" />
        <StatCard label="Selisih" value={summary.data?.net ?? 0} />
        <Card className="p-4"><p className="text-xs font-medium text-slate-600">Jumlah transaksi</p><p className="money mt-1 text-xl leading-8 font-bold xl:text-2xl">{summary.data?.transactionCount ?? 0}</p></Card>
      </section>

      <Card className="mt-4 md:mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>Tren {interval === "day" ? "harian" : "bulanan"}</CardTitle>
        </div>
        {trend.data && trend.data.length > 0 ? (
          <div className="mt-4 h-64" role="img" aria-label="Grafik batang pemasukan dan pengeluaran">
            <ResponsiveContainer>
              <BarChart data={trend.data.map((p) => ({ label: interval === "day" ? p.date.slice(8) : p.date.slice(0, 7), Pemasukan: Number(p.income), Pengeluaran: Number(p.expense) }))}>
                <CartesianGrid stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#64748b" }} />
                <YAxis tickFormatter={(v) => formatCompact(Number(v))} tick={{ fontSize: 12, fill: "#64748b" }} width={64} />
                <Tooltip formatter={(v) => formatRupiah(Number(v))} />
                <Bar dataKey="Pemasukan" fill="#059669" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Pengeluaran" fill="#e11d48" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : <EmptyState icon={BarChart3} title="Belum ada data untuk periode ini" />}
      </Card>

      <Card className="mt-4 md:mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>Per kategori</CardTitle>
          <div className="w-64"><SegmentedControl label="Jenis" value={kind} onChange={setKind} options={[
            { value: "EXPENSE", label: "Pengeluaran", active: "bg-white text-expense-600" },
            { value: "INCOME", label: "Pemasukan", active: "bg-white text-income-700" },
          ]} /></div>
        </div>
        {rows.length > 0 ? (
          <div className="mt-4 grid items-center gap-6 lg:grid-cols-[220px_1fr]">
            <div className="mx-auto h-52 w-52" role="img" aria-label="Diagram donat per kategori">
              <ResponsiveContainer><PieChart>
                <Pie data={rows.map((r) => ({ ...r, value: Number(r.amount) }))} dataKey="value" innerRadius={55} outerRadius={90} paddingAngle={2}>
                  {rows.map((r) => <Cell key={r.categoryId ?? r.name} fill={r.color} />)}
                </Pie>
                <Tooltip formatter={(v) => formatRupiah(Number(v))} />
              </PieChart></ResponsiveContainer>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm" data-testid="category-report">
                <caption className="sr-only">Rincian per kategori</caption>
                <thead><tr className="border-b border-slate-200 text-left text-xs text-slate-600"><th className="py-2 font-medium">Kategori</th><th className="py-2 text-right font-medium">Transaksi</th><th className="py-2 text-right font-medium">Nominal</th><th className="py-2 text-right font-medium">%</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.categoryId ?? r.name} className="border-b border-slate-100">
                      <td className="py-2"><span className="mr-2 inline-block size-3 rounded-full align-middle" style={{ backgroundColor: r.color }} aria-hidden="true" />{r.name}</td>
                      <td className="money py-2 text-right">{r.count}</td>
                      <td className="money py-2 text-right">{formatRupiah(r.amount)}</td>
                      <td className="money py-2 text-right">{r.percent}%</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot><tr className="font-semibold"><td className="py-2">Total</td><td /><td className="money py-2 text-right">{formatRupiah(total)}</td><td /></tr></tfoot>
              </table>
            </div>
          </div>
        ) : <EmptyState icon={BarChart3} title="Belum ada data" description="Tidak ada transaksi pada jenis dan periode ini." />}
      </Card>
    </>
  );
}
