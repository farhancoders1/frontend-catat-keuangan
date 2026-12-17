import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addMonths, format, subMonths } from "date-fns";
import { ChevronLeft, ChevronRight, Pencil, PiggyBank, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { SelectField } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { MoneyInput } from "@/components/ui/money-input";
import { ProgressBar } from "@/components/ui/progress-bar";
import { useToast } from "@/components/ui/toast";
import { del, put } from "@/lib/api";
import { formatMonth, formatRupiah } from "@/lib/format";
import { useBudgets, useCategories } from "@/lib/queries";
import type { BudgetRow } from "@/lib/types";

const badge = { SAFE: ["success", "Aman"], WARNING: ["warning", "Hampir habis"], OVER: ["danger", "Melebihi"] } as const;

function BudgetForm({ open, month, editing, onClose }: { open: boolean; month: string; editing: BudgetRow | null; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const cats = (useCategories().data ?? []).filter((c) => c.type === "EXPENSE");
  const existing = useBudgets(month).data ?? [];
  const [categoryId, setCategoryId] = useState("");
  const [limit, setLimit] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    if (!open) return;
    setError(""); setCategoryId(editing?.categoryId ?? ""); setLimit(editing ? String(Math.round(Number(editing.limit))) : "");
  }, [open, editing]);

  const save = useMutation({
    mutationFn: () => put("/budgets", { categoryId, month, limit }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["budgets"] }); toast("Anggaran disimpan."); onClose(); },
    onError: (e) => setError(e instanceof Error ? e.message : "Gagal menyimpan."),
  });
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryId) return setError("Pilih kategori pengeluaran.");
    if (!limit || Number(limit) <= 0) return setError("Batas anggaran harus lebih dari Rp 0.");
    setError(""); save.mutate();
  };
  return (
    <Modal open={open} onClose={onClose} title={editing ? "Ubah anggaran" : "Atur anggaran"}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <SelectField label="Kategori" required disabled={!!editing} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">Pilih kategori</option>
          {cats.filter((c) => editing || !existing.some((b) => b.categoryId === c.id)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </SelectField>
        <MoneyInput label="Batas per bulan" value={limit} onChange={setLimit} />
        {error && <p role="alert" className="text-sm text-danger-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Batal</Button>
          <Button type="submit" loading={save.isPending}>Simpan anggaran</Button>
        </div>
      </form>
    </Modal>
  );
}

export function BudgetsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [cursor, setCursor] = useState(() => new Date());
  const month = format(cursor, "yyyy-MM");
  const { data = [] } = useBudgets(month);
  const [form, setForm] = useState<{ open: boolean; editing: BudgetRow | null }>({ open: false, editing: null });
  const [removing, setRemoving] = useState<BudgetRow | null>(null);
  const remove = useMutation({
    mutationFn: (b: BudgetRow) => del(`/budgets/${b.id}`),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["budgets"] }); toast("Anggaran dihapus."); setRemoving(null); },
  });

  return (
    <>
      <PageHeader title="Anggaran" description="Batas pengeluaran per kategori setiap bulan."
        action={<Button onClick={() => setForm({ open: true, editing: null })}><Plus className="size-4" aria-hidden="true" />Atur anggaran</Button>} />
      <div className="mb-4 flex items-center gap-2" role="group" aria-label="Pilih bulan">
        <Button variant="secondary" size="sm" aria-label="Bulan sebelumnya" onClick={() => setCursor((d) => subMonths(d, 1))}><ChevronLeft className="size-4" aria-hidden="true" /></Button>
        <span className="min-w-36 text-center font-medium" aria-live="polite">{formatMonth(cursor)}</span>
        <Button variant="secondary" size="sm" aria-label="Bulan berikutnya" onClick={() => setCursor((d) => addMonths(d, 1))}><ChevronRight className="size-4" aria-hidden="true" /></Button>
      </div>
      {data.length === 0 ? (
        <Card><EmptyState icon={PiggyBank} title="Belum ada anggaran bulan ini" description="Tetapkan batas pengeluaran per kategori agar tetap terkendali." action={<Button onClick={() => setForm({ open: true, editing: null })}>Atur anggaran</Button>} /></Card>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {data.map((b) => (
            <li key={b.id}><Card className="space-y-2" data-testid="budget-card">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{b.category.name}</span>
                <div className="flex items-center gap-1">
                  <Badge tone={badge[b.status][0]}>{badge[b.status][1]}</Badge>
                  <button aria-label={`Ubah anggaran ${b.category.name}`} onClick={() => setForm({ open: true, editing: b })} className="flex size-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"><Pencil className="size-4" aria-hidden="true" /></button>
                  <button aria-label={`Hapus anggaran ${b.category.name}`} onClick={() => setRemoving(b)} className="flex size-9 items-center justify-center rounded-lg text-slate-600 hover:bg-expense-50 hover:text-expense-600"><Trash2 className="size-4" aria-hidden="true" /></button>
                </div>
              </div>
              <ProgressBar percent={b.percent} label={`Anggaran ${b.category.name}`} />
              <p className="money text-sm text-slate-600">{formatRupiah(b.spent)} dari {formatRupiah(b.limit)} ({b.percent}%) · sisa {formatRupiah(b.remaining)}</p>
            </Card></li>
          ))}
        </ul>
      )}
      <BudgetForm open={form.open} month={month} editing={form.editing} onClose={() => setForm((s) => ({ ...s, open: false }))} />
      <ConfirmDialog open={!!removing} title={`Hapus anggaran ${removing?.category.name ?? ""}?`} description="Transaksi tidak ikut terhapus."
        confirmLabel="Hapus" loading={remove.isPending} onConfirm={() => removing && remove.mutate(removing)} onClose={() => setRemoving(null)} />
    </>
  );
}
