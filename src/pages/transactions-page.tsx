import { Plus, Receipt, Search } from "lucide-react";
import { Fragment, useDeferredValue, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { SelectField, TextField } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { TransactionItem } from "@/features/transactions/transaction-item";
import { useQuickAdd } from "@/features/transactions/quick-add";
import { formatDateRelative } from "@/lib/format";
import { useTransactions } from "@/lib/queries";

export function TransactionsPage() {
  const quick = useQuickAdd();
  const [page, setPage] = useState(1);
  const [type, setType] = useState("");
  const [search, setSearch] = useState("");
  const q = useDeferredValue(search);
  const { data, isLoading, isError, refetch } = useTransactions({ page, limit: 20, type: type || undefined, q: q || undefined });

  const groups = new Map<string, NonNullable<typeof data>["data"]>();
  for (const t of data?.data ?? []) {
    const k = t.date.slice(0, 10);
    groups.set(k, [...(groups.get(k) ?? []), t]);
  }

  return (
    <>
      <PageHeader title="Transaksi" action={<Button onClick={quick.open}><Plus className="size-4" aria-hidden="true" />Tambah</Button>} />
      <Card className="mb-4 grid gap-3 sm:grid-cols-2">
        <TextField label="Cari catatan" type="search" placeholder="mis. makan siang" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <SelectField label="Tipe" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
          <option value="">Semua</option>
          <option value="EXPENSE">Pengeluaran</option>
          <option value="INCOME">Pemasukan</option>
          <option value="TRANSFER">Transfer</option>
        </SelectField>
      </Card>

      <Card className="p-0 md:p-0">
        {isLoading ? <div className="space-y-3 p-4">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-12" />)}</div>
        : isError ? <EmptyState icon={Search} title="Gagal memuat transaksi" action={<Button onClick={() => refetch()}>Coba lagi</Button>} />
        : groups.size === 0 ? <EmptyState icon={Receipt} title="Belum ada transaksi" description={q || type ? "Tidak ada transaksi yang cocok dengan filter." : "Catat yang pertama yuk."} action={<Button onClick={quick.open}>Catat transaksi</Button>} />
        : [...groups].map(([date, items]) => (
          <Fragment key={date}>
            <h2 className="border-b border-slate-100 bg-slate-50 px-4 py-2 text-xs font-medium text-slate-600">{formatDateRelative(date)}</h2>
            <ul className="divide-y divide-slate-100 px-4">{items.map((t) => <TransactionItem key={t.id} tx={t} />)}</ul>
          </Fragment>
        ))}
      </Card>

      {data && data.meta.totalPages > 1 && (
        <nav aria-label="Halaman" className="mt-4 flex items-center justify-between">
          <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Sebelumnya</Button>
          <span className="text-sm text-slate-600">Halaman {data.meta.page} dari {data.meta.totalPages}</span>
          <Button variant="secondary" disabled={page >= data.meta.totalPages} onClick={() => setPage((p) => p + 1)}>Berikutnya</Button>
        </nav>
      )}
    </>
  );
}
