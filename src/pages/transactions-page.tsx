import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Receipt, Search } from "lucide-react";
import { Fragment, useDeferredValue, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { SelectField, TextField } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { TransactionItem } from "@/features/transactions/transaction-item";
import { useQuickAdd } from "@/features/transactions/quick-add";
import { del, post } from "@/lib/api";
import { formatDateRelative } from "@/lib/format";
import { invalidateMoney } from "@/lib/invalidate";
import { useCategories, useTransactions, useWallets } from "@/lib/queries";
import type { Transaction } from "@/lib/types";

const EMPTY = { type: "", categoryId: "", walletId: "", from: "", to: "", sort: "date_desc" };

export function TransactionsPage() {
  const quick = useQuickAdd();
  const qc = useQueryClient();
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [f, setF] = useState(EMPTY);
  const q = useDeferredValue(search);
  const categories = useCategories().data ?? [];
  const wallets = useWallets().data ?? [];
  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => { setF((s) => ({ ...s, [k]: e.target.value })); setPage(1); };
  const { data, isLoading, isError, refetch } = useTransactions({
    page, limit: 20, q: q || undefined, type: f.type || undefined, categoryId: f.categoryId || undefined,
    walletId: f.walletId || undefined, from: f.from || undefined, to: f.to || undefined, sort: f.sort,
  });
  const filtered = !!(q || f.type || f.categoryId || f.walletId || f.from || f.to);

  const remove = useMutation({
    mutationFn: (t: Transaction) => del(`/transactions/${t.id}`),
    onSuccess: async (_d, t) => {
      await invalidateMoney(qc);
      toast("Transaksi dihapus.", { action: { label: "Urungkan", onClick: async () => { await post(`/transactions/${t.id}/restore`); await invalidateMoney(qc); toast("Transaksi dikembalikan."); } } });
    },
    onError: (e) => toast(e instanceof Error ? e.message : "Gagal menghapus.", { tone: "error" }),
  });

  const groups = new Map<string, Transaction[]>();
  for (const t of data?.data ?? []) {
    const k = t.date.slice(0, 10);
    groups.set(k, [...(groups.get(k) ?? []), t]);
  }

  return (
    <>
      <PageHeader title="Transaksi" action={<Button onClick={quick.open}><Plus className="size-4" aria-hidden="true" />Tambah</Button>} />
      <Card className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <TextField label="Cari catatan" type="search" placeholder="mis. makan siang" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <SelectField label="Tipe" value={f.type} onChange={set("type")}>
          <option value="">Semua</option><option value="EXPENSE">Pengeluaran</option><option value="INCOME">Pemasukan</option><option value="TRANSFER">Transfer</option>
        </SelectField>
        <SelectField label="Kategori" value={f.categoryId} onChange={set("categoryId")}>
          <option value="">Semua</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.type === "INCOME" ? "masuk" : "keluar"})</option>)}
        </SelectField>
        <SelectField label="Dompet" value={f.walletId} onChange={set("walletId")}>
          <option value="">Semua</option>{wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </SelectField>
        <TextField label="Dari tanggal" type="date" value={f.from} max={f.to || undefined} onChange={set("from")} />
        <TextField label="Sampai tanggal" type="date" value={f.to} min={f.from || undefined} onChange={set("to")} />
        <SelectField label="Urutkan" value={f.sort} onChange={set("sort")}>
          <option value="date_desc">Terbaru</option><option value="date_asc">Terlama</option>
          <option value="amount_desc">Nominal terbesar</option><option value="amount_asc">Nominal terkecil</option>
        </SelectField>
        {filtered && <div className="flex items-end"><Button variant="ghost" onClick={() => { setF(EMPTY); setSearch(""); setPage(1); }}>Reset filter</Button></div>}
      </Card>

      <Card className="p-0 md:p-0">
        {isLoading ? <div className="space-y-3 p-4">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-12" />)}</div>
        : isError ? <EmptyState icon={Search} title="Gagal memuat transaksi" action={<Button onClick={() => refetch()}>Coba lagi</Button>} />
        : groups.size === 0 ? <EmptyState icon={Receipt} title="Belum ada transaksi" description={filtered ? "Tidak ada transaksi yang cocok dengan filter." : "Catat yang pertama yuk."} action={!filtered ? <Button onClick={quick.open}>Catat transaksi</Button> : undefined} />
        : [...groups].map(([date, items]) => (
          <Fragment key={date}>
            <h2 className="border-b border-slate-100 bg-slate-50 px-4 py-2 text-xs font-medium text-slate-600">{formatDateRelative(date)}</h2>
            <ul className="divide-y divide-slate-100 px-4">{items.map((t) => <TransactionItem key={t.id} tx={t} onEdit={quick.edit} onDelete={(x) => remove.mutate(x)} />)}</ul>
          </Fragment>
        ))}
      </Card>

      {data && data.meta.totalPages > 1 && (
        <nav aria-label="Halaman" className="mt-4 flex items-center justify-between">
          <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Sebelumnya</Button>
          <span className="text-sm text-slate-600">Halaman {data.meta.page} dari {data.meta.totalPages} · {data.meta.total} transaksi</span>
          <Button variant="secondary" disabled={page >= data.meta.totalPages} onClick={() => setPage((p) => p + 1)}>Berikutnya</Button>
        </nav>
      )}
    </>
  );
}
