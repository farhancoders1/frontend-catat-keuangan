import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Wallet as WalletIcon } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { SelectField, TextField } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { post } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { useWallets } from "@/lib/queries";

const typeLabel = { CASH: "Tunai", BANK: "Bank", EWALLET: "E-wallet", OTHER: "Lainnya" } as const;
const schema = z.object({
  name: z.string().trim().min(1, "Nama dompet wajib diisi"),
  type: z.enum(["CASH", "BANK", "EWALLET", "OTHER"]),
  initialBalance: z.string().regex(/^-?\d*$/, "Hanya angka").optional(),
});

export function WalletsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useWallets();
  const [open, setOpen] = useState(false);
  const { register, handleSubmit, reset, setError, formState: { errors } } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema), defaultValues: { type: "CASH", initialBalance: "0" },
  });
  const create = useMutation({
    mutationFn: (v: z.infer<typeof schema>) => post("/wallets", { ...v, initialBalance: v.initialBalance || "0" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["wallets"] }); setOpen(false); reset(); },
    onError: (e) => setError("name", { message: e instanceof Error ? e.message : "Gagal menyimpan" }),
  });

  return (
    <>
      <PageHeader title="Dompet" description="Tempat uang Anda berada: tunai, rekening bank, atau e-wallet."
        action={<Button onClick={() => setOpen(true)}><Plus className="size-4" aria-hidden="true" />Tambah dompet</Button>} />
      {!isLoading && data?.length === 0 ? (
        <Card><EmptyState icon={WalletIcon} title="Tambahkan dompet pertama" description="Dompet diperlukan sebelum mencatat transaksi." action={<Button onClick={() => setOpen(true)}>Tambah dompet</Button>} /></Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data?.map((w) => (
            <li key={w.id}><Card>
              <p className="text-xs font-medium text-slate-600">{typeLabel[w.type]}</p>
              <p className="mt-0.5 font-semibold">{w.name}</p>
              <p className="money mt-2 text-2xl font-bold">{formatRupiah(w.balance)}</p>
            </Card></li>
          ))}
        </ul>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Tambah dompet">
        <form noValidate className="flex flex-col gap-4" onSubmit={handleSubmit((v) => create.mutate(v))}>
          <TextField label="Nama dompet" required placeholder="mis. BCA" error={errors.name?.message} {...register("name")} />
          <SelectField label="Tipe" {...register("type")}>
            {Object.entries(typeLabel).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </SelectField>
          <TextField label="Saldo awal (Rp)" inputMode="numeric" error={errors.initialBalance?.message} {...register("initialBalance")} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
            <Button type="submit" loading={create.isPending}>Simpan</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
