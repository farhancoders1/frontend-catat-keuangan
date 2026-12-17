import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { SelectField, TextField } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { MoneyInput } from "@/components/ui/money-input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ApiError, patch, post } from "@/lib/api";
import { invalidateMoney } from "@/lib/invalidate";
import { useToast } from "@/components/ui/toast";
import type { Transaction } from "@/lib/types";
import { toISODate } from "@/lib/format";
import { useCategories, useWallets } from "@/lib/queries";

const schema = z
  .object({
    type: z.enum(["EXPENSE", "INCOME", "TRANSFER"]),
    amount: z.string().min(1, "Nominal wajib diisi").refine((v) => Number(v) > 0, "Nominal harus lebih dari Rp 0."),
    date: z.string().min(1, "Tanggal wajib diisi"),
    walletId: z.string().min(1, "Pilih dompet"),
    toWalletId: z.string().optional(),
    categoryId: z.string().optional(),
    note: z.string().max(500).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.type === "TRANSFER") {
      if (!v.toWalletId) ctx.addIssue({ code: "custom", path: ["toWalletId"], message: "Pilih dompet tujuan" });
      else if (v.toWalletId === v.walletId) ctx.addIssue({ code: "custom", path: ["toWalletId"], message: "Dompet tujuan harus berbeda" });
    } else if (!v.categoryId) ctx.addIssue({ code: "custom", path: ["categoryId"], message: "Pilih kategori" });
  });
type Values = z.infer<typeof schema>;

const LAST_WALLET = "last-wallet";

export function TransactionFormModal({ open, onClose, editing }: { open: boolean; onClose: () => void; editing?: Transaction | null }) {
  const qc = useQueryClient();
  const toast = useToast();
  const wallets = useWallets().data ?? [];
  const categories = useCategories().data ?? [];

  const { register, control, handleSubmit, watch, reset, setValue, setError, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { type: "EXPENSE", amount: "", date: toISODate(new Date()), walletId: "", note: "" },
  });
  const type = watch("type");
  const cats = useMemo(() => categories.filter((c) => c.type === type), [categories, type]);

  // Default pintar: tanggal hari ini, dompet terakhir dipakai. Saat mengubah: isi dari transaksi.
  useEffect(() => {
    if (!open) return;
    if (editing) {
      reset({
        type: editing.type, amount: String(Math.round(Number(editing.amount))), date: editing.date.slice(0, 10),
        walletId: editing.walletId, toWalletId: editing.toWalletId ?? "", categoryId: editing.categoryId ?? "", note: editing.note ?? "",
      });
      return;
    }
    const last = localStorage.getItem(LAST_WALLET);
    reset({ type: "EXPENSE", amount: "", date: toISODate(new Date()), note: "",
      walletId: wallets.find((w) => w.id === last)?.id ?? wallets[0]?.id ?? "" });
  }, [open, editing, wallets, reset]);

  const save = useMutation({
    mutationFn: (v: Values) => {
      const body = {
        type: v.type, amount: v.amount, date: v.date, walletId: v.walletId, note: v.note || null,
        ...(v.type === "TRANSFER" ? { toWalletId: v.toWalletId, categoryId: null } : { categoryId: v.categoryId, toWalletId: null }),
      };
      return editing ? patch(`/transactions/${editing.id}`, body) : post("/transactions", body);
    },
    onSuccess: async (_d, v) => {
      if (!editing) localStorage.setItem(LAST_WALLET, v.walletId);
      await invalidateMoney(qc);
      toast(editing ? "Transaksi diperbarui." : "Transaksi disimpan.");
      onClose();
    },
    onError: (e) => {
      if (e instanceof ApiError && e.details) e.details.forEach((d) => setError(d.path as keyof Values, { message: d.message }));
      else setError("root", { message: e instanceof Error ? e.message : "Gagal menyimpan." });
    },
  });

  return (
    <Modal open={open} onClose={onClose} title={editing ? "Ubah transaksi" : "Tambah transaksi"}>
      <form onSubmit={handleSubmit((v) => save.mutate(v))} className="flex flex-col gap-4" noValidate>
        <Controller control={control} name="type" render={({ field }) => (
          <SegmentedControl label="Tipe transaksi" value={field.value} onChange={(v) => { field.onChange(v); setValue("categoryId", ""); }} options={[
            { value: "EXPENSE", label: "Pengeluaran", active: "bg-white text-expense-600" },
            { value: "INCOME", label: "Pemasukan", active: "bg-white text-income-700" },
            { value: "TRANSFER", label: "Transfer", active: "bg-white text-transfer-600" },
          ]} />
        )} />
        <Controller control={control} name="amount" render={({ field }) => (
          <MoneyInput autoFocus value={field.value} onChange={field.onChange} error={errors.amount?.message} />
        )} />
        {type !== "TRANSFER" && (
          <SelectField label="Kategori" required error={errors.categoryId?.message} {...register("categoryId")}>
            <option value="">Pilih kategori</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </SelectField>
        )}
        <SelectField label={type === "TRANSFER" ? "Dari dompet" : "Dompet"} required error={errors.walletId?.message} {...register("walletId")}>
          <option value="">Pilih dompet</option>
          {wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </SelectField>
        {type === "TRANSFER" && (
          <SelectField label="Ke dompet" required error={errors.toWalletId?.message} {...register("toWalletId")}>
            <option value="">Pilih dompet tujuan</option>
            {wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </SelectField>
        )}
        <TextField label="Tanggal" type="date" required error={errors.date?.message} {...register("date")} />
        <TextField label="Catatan" placeholder="Opsional" error={errors.note?.message} {...register("note")} />
        {errors.root?.message && <p role="alert" className="rounded-lg bg-expense-50 p-3 text-sm text-expense-700">{errors.root.message}</p>}
        {wallets.length === 0 && <p className="rounded-lg bg-warning-50 p-3 text-sm text-warning-700">Buat dompet dulu di menu Dompet sebelum mencatat transaksi.</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>Batal</Button>
          <Button type="submit" loading={save.isPending} disabled={wallets.length === 0}>Simpan transaksi</Button>
        </div>
      </form>
    </Modal>
  );
}
