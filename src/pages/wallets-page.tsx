import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Archive, Pencil, Plus, Wallet as WalletIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { SelectField, TextField } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { del, patch, post } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { useWallets } from "@/lib/queries";
import type { Wallet } from "@/lib/types";

const typeLabel = { CASH: "Tunai", BANK: "Bank", EWALLET: "E-wallet", OTHER: "Lainnya" } as const;
const schema = z.object({
  name: z.string().trim().min(1, "Nama dompet wajib diisi").max(60),
  type: z.enum(["CASH", "BANK", "EWALLET", "OTHER"]),
  initialBalance: z.string().regex(/^-?\d*$/, "Hanya angka").optional(),
});
type Values = z.infer<typeof schema>;

function WalletForm({ open, editing, onClose }: { open: boolean; editing: Wallet | null; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const { register, handleSubmit, reset, setError, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) });
  useEffect(() => {
    if (open) reset(editing
      ? { name: editing.name, type: editing.type, initialBalance: String(Math.round(Number(editing.initialBalance))) }
      : { name: "", type: "CASH", initialBalance: "0" });
  }, [open, editing, reset]);
  const save = useMutation({
    mutationFn: (v: Values) => {
      const body = { ...v, initialBalance: v.initialBalance || "0" };
      return editing ? patch(`/wallets/${editing.id}`, body) : post("/wallets", body);
    },
    onSuccess: async () => {
      await Promise.all([qc.invalidateQueries({ queryKey: ["wallets"] }), qc.invalidateQueries({ queryKey: ["transactions"] })]);
      toast(editing ? "Dompet diperbarui." : "Dompet ditambahkan.");
      onClose();
    },
    onError: (e) => setError("name", { message: e instanceof Error ? e.message : "Gagal menyimpan" }),
  });
  return (
    <Modal open={open} onClose={onClose} title={editing ? "Ubah dompet" : "Tambah dompet"}>
      <form noValidate className="flex flex-col gap-4" onSubmit={handleSubmit((v) => save.mutate(v))}>
        <TextField label="Nama dompet" required placeholder="mis. BCA" error={errors.name?.message} {...register("name")} />
        <SelectField label="Tipe" {...register("type")}>
          {Object.entries(typeLabel).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </SelectField>
        <TextField label="Saldo awal (Rp)" inputMode="numeric" error={errors.initialBalance?.message} {...register("initialBalance")} />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Batal</Button>
          <Button type="submit" loading={save.isPending}>Simpan</Button>
        </div>
      </form>
    </Modal>
  );
}

export function WalletsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const { data, isLoading } = useWallets();
  const [form, setForm] = useState<{ open: boolean; editing: Wallet | null }>({ open: false, editing: null });
  const [archiving, setArchiving] = useState<Wallet | null>(null);
  const archive = useMutation({
    mutationFn: (w: Wallet) => del(`/wallets/${w.id}`),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["wallets"] }); toast("Dompet diarsipkan. Riwayat transaksi tetap tersimpan."); setArchiving(null); },
    onError: (e) => toast(e instanceof Error ? e.message : "Gagal mengarsipkan.", { tone: "error" }),
  });
  const openNew = () => setForm({ open: true, editing: null });

  return (
    <>
      <PageHeader title="Dompet" description="Tempat uang Anda berada: tunai, rekening bank, atau e-wallet."
        action={<Button onClick={openNew}><Plus className="size-4" aria-hidden="true" />Tambah dompet</Button>} />
      {!isLoading && data?.length === 0 ? (
        <Card><EmptyState icon={WalletIcon} title="Tambahkan dompet pertama" description="Dompet diperlukan sebelum mencatat transaksi." action={<Button onClick={openNew}>Tambah dompet</Button>} /></Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data?.map((w) => (
            <li key={w.id}><Card data-testid="wallet-card">
              <div className="flex items-start justify-between gap-2">
                <div><p className="text-xs font-medium text-slate-600">{typeLabel[w.type]}</p><p className="mt-0.5 font-semibold">{w.name}</p></div>
                <div className="flex">
                  <button aria-label={`Ubah dompet ${w.name}`} onClick={() => setForm({ open: true, editing: w })} className="flex size-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"><Pencil className="size-4" aria-hidden="true" /></button>
                  <button aria-label={`Arsipkan dompet ${w.name}`} onClick={() => setArchiving(w)} className="flex size-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"><Archive className="size-4" aria-hidden="true" /></button>
                </div>
              </div>
              <p className="money mt-2 text-2xl font-bold">{formatRupiah(w.balance)}</p>
            </Card></li>
          ))}
        </ul>
      )}
      <WalletForm open={form.open} editing={form.editing} onClose={() => setForm((s) => ({ ...s, open: false }))} />
      <ConfirmDialog open={!!archiving} title={`Arsipkan dompet ${archiving?.name ?? ""}?`}
        description="Dompet tidak akan muncul lagi di pilihan, tetapi riwayat transaksinya tetap tersimpan."
        confirmLabel="Arsipkan" loading={archive.isPending} onConfirm={() => archiving && archive.mutate(archiving)} onClose={() => setArchiving(null)} />
    </>
  );
}
