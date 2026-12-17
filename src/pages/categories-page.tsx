import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Archive, Pencil, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SelectField, TextField } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { del, patch, post } from "@/lib/api";
import { cn } from "@/lib/cn";
import { CATEGORY_COLORS } from "@/lib/palette";
import { useCategories } from "@/lib/queries";
import type { Category } from "@/lib/types";

const schema = z.object({
  name: z.string().trim().min(1, "Nama kategori wajib diisi").max(60),
  type: z.enum(["EXPENSE", "INCOME"]),
  color: z.string(),
});
type Values = z.infer<typeof schema>;

function CategoryForm({ open, editing, onClose }: { open: boolean; editing: Category | null; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const { register, control, handleSubmit, reset, setError, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) });
  useEffect(() => {
    if (open) reset(editing ? { name: editing.name, type: editing.type, color: editing.color ?? CATEGORY_COLORS[9] } : { name: "", type: "EXPENSE", color: CATEGORY_COLORS[0] });
  }, [open, editing, reset]);
  const save = useMutation({
    mutationFn: (v: Values) => editing ? patch(`/categories/${editing.id}`, { name: v.name, color: v.color }) : post("/categories", v),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["categories"] }); toast(editing ? "Kategori diperbarui." : "Kategori ditambahkan."); onClose(); },
    onError: (e) => setError("name", { message: e instanceof Error ? e.message : "Gagal menyimpan" }),
  });
  return (
    <Modal open={open} onClose={onClose} title={editing ? "Ubah kategori" : "Tambah kategori"}>
      <form noValidate className="flex flex-col gap-4" onSubmit={handleSubmit((v) => save.mutate(v))}>
        <TextField label="Nama kategori" required error={errors.name?.message} {...register("name")} />
        <SelectField label="Tipe" disabled={!!editing} hint={editing ? "Tipe tidak dapat diubah." : undefined} {...register("type")}>
          <option value="EXPENSE">Pengeluaran</option><option value="INCOME">Pemasukan</option>
        </SelectField>
        <Controller control={control} name="color" render={({ field }) => (
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Warna</legend>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_COLORS.map((c) => (
                <button key={c} type="button" aria-label={`Warna ${c}`} aria-pressed={field.value === c} onClick={() => field.onChange(c)}
                  className={cn("size-8 rounded-full ring-offset-2", field.value === c && "ring-2 ring-slate-900")} style={{ backgroundColor: c }} />
              ))}
            </div>
          </fieldset>
        )} />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Batal</Button>
          <Button type="submit" loading={save.isPending}>Simpan</Button>
        </div>
      </form>
    </Modal>
  );
}

export function CategoriesPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const { data = [] } = useCategories();
  const [form, setForm] = useState<{ open: boolean; editing: Category | null }>({ open: false, editing: null });
  const [archiving, setArchiving] = useState<Category | null>(null);
  const archive = useMutation({
    mutationFn: (c: Category) => del(`/categories/${c.id}`),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["categories"] }); toast("Kategori diarsipkan."); setArchiving(null); },
  });
  const groups = [["EXPENSE", "Pengeluaran"], ["INCOME", "Pemasukan"]] as const;

  return (
    <>
      <PageHeader title="Kategori" description="Kelompokkan transaksi sesuai kebiasaan Anda."
        action={<Button onClick={() => setForm({ open: true, editing: null })}><Plus className="size-4" aria-hidden="true" />Tambah kategori</Button>} />
      <div className="grid gap-4 md:grid-cols-2">
        {groups.map(([type, label]) => (
          <Card key={type}>
            <CardTitle>{label}</CardTitle>
            <ul className="mt-3 divide-y divide-slate-100">
              {data.filter((c) => c.type === type).map((c) => (
                <li key={c.id} className="flex items-center gap-3 py-2 text-sm" data-testid="category-row">
                  <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: c.color ?? "#64748b" }} aria-hidden="true" />
                  <span className="flex-1">{c.name}</span>
                  <button aria-label={`Ubah kategori ${c.name}`} onClick={() => setForm({ open: true, editing: c })} className="flex size-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"><Pencil className="size-4" aria-hidden="true" /></button>
                  <button aria-label={`Arsipkan kategori ${c.name}`} onClick={() => setArchiving(c)} className="flex size-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"><Archive className="size-4" aria-hidden="true" /></button>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
      <CategoryForm open={form.open} editing={form.editing} onClose={() => setForm((s) => ({ ...s, open: false }))} />
      <ConfirmDialog open={!!archiving} title={`Arsipkan kategori ${archiving?.name ?? ""}?`}
        description="Kategori tidak akan muncul di pilihan baru. Transaksi lama tetap memakai kategori ini."
        confirmLabel="Arsipkan" loading={archive.isPending} onConfirm={() => archiving && archive.mutate(archiving)} onClose={() => setArchiving(null)} />
    </>
  );
}
