import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Download, FileSpreadsheet, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { SelectField, TextField } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { ApiError, del, download, qs, upload } from "@/lib/api";
import { cn } from "@/lib/cn";
import { invalidateMoney } from "@/lib/invalidate";
import { useCategories, useWallets } from "@/lib/queries";

interface Preview { headers: string[]; totalRows: number; sample: Record<string, string>[]; suggestedMapping: Record<string, string | null> }
interface Result { batchId: string | null; imported: number; failed: number; createdCategories: number; dryRun: boolean; errors: { row: number; reason: string; data: Record<string, string> }[] }
type Mapping = { date: string; amount: string; type: string; category: string; wallet: string; note: string };

const FIELDS: { key: keyof Mapping; label: string; required?: boolean; hint?: string }[] = [
  { key: "date", label: "Tanggal", required: true },
  { key: "amount", label: "Nominal", required: true, hint: "Contoh: 45.000 atau Rp 1.250.000" },
  { key: "type", label: "Tipe (Pemasukan/Pengeluaran)", hint: "Kosongkan: nominal negatif dianggap pengeluaran" },
  { key: "category", label: "Kategori", hint: "Kosong = Lainnya" },
  { key: "wallet", label: "Dompet", hint: "Kosong = dompet bawaan" },
  { key: "note", label: "Catatan" },
];
const STEPS = ["Unggah", "Petakan kolom", "Tinjau", "Selesai"];

const csvEscape = (v: string | number) => (/[",\n\r]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
function downloadFailedRows(errors: Result["errors"]) {
  const heads = Object.keys(errors[0]?.data ?? {});
  const lines = [["Baris", "Alasan", ...heads], ...errors.map((e) => [e.row, e.reason, ...heads.map((h) => e.data[h] ?? "")])];
  const blob = new Blob(["\uFEFF" + lines.map((l) => l.map(csvEscape).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "baris-gagal-impor.csv" });
  document.body.append(a); a.click(); a.remove();
}

function ImportCard() {
  const qc = useQueryClient();
  const toast = useToast();
  const wallets = useWallets().data ?? [];
  const input = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [mapping, setMapping] = useState<Mapping>({ date: "", amount: "", type: "", category: "", wallet: "", note: "" });
  const [walletId, setWalletId] = useState("");
  const [createCategories, setCreateCategories] = useState(true);
  const [dry, setDry] = useState<Result | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  const reset = () => { setStep(0); setFile(null); setPreview(null); setDry(null); setResult(null); setError(""); if (input.current) input.current.value = ""; };
  const form = (dryRun: boolean) => {
    const f = new FormData();
    f.append("file", file!);
    f.append("mapping", JSON.stringify(Object.fromEntries(Object.entries(mapping).map(([k, v]) => [k, v || null]))));
    f.append("walletId", walletId); f.append("createCategories", String(createCategories)); f.append("dryRun", String(dryRun));
    return f;
  };
  const fail = (e: unknown) => setError(e instanceof ApiError ? e.message : "Terjadi kesalahan. Coba lagi.");

  const doPreview = useMutation({
    mutationFn: (f: File) => { const fd = new FormData(); fd.append("file", f); return upload<{ data: Preview }>("/import/preview", fd); },
    onSuccess: ({ data }) => {
      setPreview(data); setStep(1); setError("");
      setMapping(Object.fromEntries(Object.keys(mapping).map((k) => [k, data.suggestedMapping[k] ?? ""])) as Mapping);
      setWalletId((w) => w || wallets[0]?.id || "");
    },
    onError: fail,
  });
  const validate = useMutation({
    mutationFn: () => upload<{ data: Result }>("/import/commit", form(true)),
    onSuccess: ({ data }) => { setDry(data); setStep(2); setError(""); }, onError: fail,
  });
  const commit = useMutation({
    mutationFn: () => upload<{ data: Result }>("/import/commit", form(false)),
    onSuccess: async ({ data }) => { setResult(data); setStep(3); setError(""); await Promise.all([invalidateMoney(qc), qc.invalidateQueries({ queryKey: ["categories"] })]); }, onError: fail,
  });
  const undo = useMutation({
    mutationFn: () => del<{ data: { removed: number } }>(`/import/${result!.batchId}`),
    onSuccess: async ({ data }) => { await invalidateMoney(qc); toast(`${data.removed} transaksi dari impor ini dibatalkan.`); reset(); }, onError: fail,
  });

  const pick = (f: File | undefined) => {
    if (!f) return;
    if (!/\.(csv|xlsx)$/i.test(f.name)) return setError("Format file harus .csv atau .xlsx.");
    if (f.size > 5 * 1024 * 1024) return setError("Ukuran file maksimal 5 MB.");
    setFile(f); setError(""); doPreview.mutate(f);
  };
  const mapOk = mapping.date && mapping.amount && walletId;

  return (
    <Card>
      <CardTitle>Impor dari Excel / CSV</CardTitle>
      <ol className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm" aria-label="Langkah impor">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined} className={cn("flex items-center gap-2", i === step ? "font-semibold text-primary-700" : i < step ? "text-slate-900" : "text-slate-500")}>
            <span className={cn("flex size-6 items-center justify-center rounded-full text-xs", i < step ? "bg-success-600 text-white" : i === step ? "bg-primary-600 text-white" : "bg-slate-100")}>{i < step ? <Check className="size-3.5" aria-hidden="true" /> : i + 1}</span>{s}
          </li>
        ))}
      </ol>
      {error && <p role="alert" className="mt-4 rounded-lg bg-expense-50 p-3 text-sm text-expense-700">{error}</p>}

      {step === 0 && (
        <div className="mt-4">
          <div onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files[0]); }}
            className={cn("flex flex-col items-center gap-2 rounded-xl border-2 border-dashed p-8 text-center", dragging ? "border-primary-600 bg-primary-50" : "border-slate-300")}>
            <Upload className="size-8 text-slate-400" aria-hidden="true" />
            <p className="text-sm text-slate-600">Tarik file ke sini, atau</p>
            <Button loading={doPreview.isPending} onClick={() => input.current?.click()}>Pilih file</Button>
            <input ref={input} type="file" accept=".csv,.xlsx" className="sr-only" aria-label="Pilih file impor" data-testid="import-file" onChange={(e) => pick(e.target.files?.[0])} />
            <p className="text-xs text-slate-600">.csv atau .xlsx, maksimal 5 MB dan 20.000 baris</p>
          </div>
          <p className="mt-3 text-sm text-slate-600">Belum punya format? Unduh template:{" "}
            <button className="font-medium text-primary-600 hover:underline" onClick={() => download(`/export/template${qs({ format: "xlsx" })}`, "template.xlsx")}>XLSX</button>{" · "}
            <button className="font-medium text-primary-600 hover:underline" onClick={() => download(`/export/template${qs({ format: "csv" })}`, "template.csv")}>CSV</button></p>
        </div>
      )}

      {step === 1 && preview && (
        <div className="mt-4 space-y-4">
          <p className="text-sm text-slate-600"><strong>{file?.name}</strong> · {preview.totalRows.toLocaleString("id-ID")} baris. Cocokkan kolom file Anda dengan kolom aplikasi.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {FIELDS.map((f) => (
              <SelectField key={f.key} label={f.label} required={f.required} hint={f.hint} value={mapping[f.key]} onChange={(e) => setMapping((m) => ({ ...m, [f.key]: e.target.value }))}>
                <option value="">{f.required ? "Pilih kolom" : "— Tidak ada —"}</option>
                {preview.headers.map((h) => <option key={h} value={h}>{h}</option>)}
              </SelectField>
            ))}
            <SelectField label="Dompet bawaan" required value={walletId} onChange={(e) => setWalletId(e.target.value)} hint="Dipakai bila kolom dompet kosong">
              <option value="">Pilih dompet</option>{wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </SelectField>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4" checked={createCategories} onChange={(e) => setCreateCategories(e.target.checked)} />Buat kategori baru otomatis bila belum ada</label>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-xs"><caption className="sr-only">Pratinjau 10 baris pertama</caption>
              <thead className="bg-slate-50 text-left"><tr>{preview.headers.map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
              <tbody>{preview.sample.map((r, i) => <tr key={i} className="border-t border-slate-100">{preview.headers.map((h) => <td key={h} className="px-3 py-1.5 whitespace-nowrap">{r[h]}</td>)}</tr>)}</tbody>
            </table>
          </div>
          <div className="flex justify-between gap-2"><Button variant="secondary" onClick={reset}>Ganti file</Button>
            <Button disabled={!mapOk} loading={validate.isPending} onClick={() => validate.mutate()}>Validasi data</Button></div>
        </div>
      )}

      {step === 2 && dry && (
        <div className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg bg-income-50 p-3"><p className="text-xs text-slate-600">Siap diimpor</p><p className="money text-xl font-bold text-income-700" data-testid="dry-ok">{dry.imported.toLocaleString("id-ID")}</p></div>
            <div className="rounded-lg bg-expense-50 p-3"><p className="text-xs text-slate-600">Akan dilewati</p><p className="money text-xl font-bold text-expense-700" data-testid="dry-fail">{dry.failed.toLocaleString("id-ID")}</p></div>
            <div className="rounded-lg bg-slate-100 p-3"><p className="text-xs text-slate-600">Kategori baru</p><p className="money text-xl font-bold">{dry.createdCategories}</p></div>
          </div>
          {dry.errors.length > 0 && <ErrorList errors={dry.errors} />}
          <div className="flex justify-between gap-2"><Button variant="secondary" onClick={() => setStep(1)}>Kembali</Button>
            <Button disabled={dry.imported === 0} loading={commit.isPending} onClick={() => commit.mutate()}>Impor {dry.imported.toLocaleString("id-ID")} transaksi</Button></div>
        </div>
      )}

      {step === 3 && result && (
        <div className="mt-4 space-y-4">
          <p role="status" className="text-lg font-semibold" data-testid="import-summary">{result.imported.toLocaleString("id-ID")} berhasil · {result.failed.toLocaleString("id-ID")} dilewati</p>
          {result.createdCategories > 0 && <p className="text-sm text-slate-600">{result.createdCategories} kategori baru dibuat.</p>}
          {result.errors.length > 0 && <ErrorList errors={result.errors} />}
          <div className="flex flex-wrap gap-2">
            {result.errors.length > 0 && <Button variant="secondary" onClick={() => downloadFailedRows(result.errors)}><Download className="size-4" aria-hidden="true" />Unduh baris gagal</Button>}
            {result.batchId && <Button variant="danger" loading={undo.isPending} onClick={() => undo.mutate()}>Batalkan impor</Button>}
            <Button onClick={reset}>Selesai</Button>
          </div>
        </div>
      )}
    </Card>
  );
}

function ErrorList({ errors }: { errors: Result["errors"] }) {
  return (
    <details className="rounded-lg border border-slate-200 p-3 text-sm" open={errors.length <= 5}>
      <summary className="cursor-pointer font-medium">Lihat baris bermasalah ({errors.length})</summary>
      <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto">{errors.slice(0, 200).map((e) => <li key={e.row}><span className="font-medium">Baris {e.row}:</span> {e.reason}</li>)}</ul>
      {errors.length > 200 && <p className="mt-1 text-xs text-slate-600">Menampilkan 200 pertama. Unduh daftar lengkap setelah impor.</p>}
    </details>
  );
}

function ExportCard() {
  const toast = useToast();
  const wallets = useWallets().data ?? [];
  const categories = useCategories().data ?? [];
  const [f, setF] = useState({ format: "xlsx", from: "", to: "", type: "", walletId: "", categoryId: "" });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((s) => ({ ...s, [k]: e.target.value }));
  const run = async () => {
    setBusy(true);
    try { await download(`/export/transactions${qs({ ...f, from: f.from || undefined, to: f.to || undefined })}`, `transaksi.${f.format}`); toast("File diunduh."); }
    catch (e) { toast(e instanceof Error ? e.message : "Gagal mengunduh.", { tone: "error" }); }
    finally { setBusy(false); }
  };
  return (
    <Card>
      <CardTitle>Ekspor transaksi</CardTitle>
      <p className="mt-1 text-sm text-slate-600">Unduh data sesuai filter. Hasil XLSX bisa diimpor kembali.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <TextField label="Dari tanggal" type="date" value={f.from} onChange={set("from")} />
        <TextField label="Sampai tanggal" type="date" value={f.to} onChange={set("to")} />
        <SelectField label="Tipe" value={f.type} onChange={set("type")}><option value="">Semua</option><option value="EXPENSE">Pengeluaran</option><option value="INCOME">Pemasukan</option><option value="TRANSFER">Transfer</option></SelectField>
        <SelectField label="Dompet" value={f.walletId} onChange={set("walletId")}><option value="">Semua</option>{wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</SelectField>
        <SelectField label="Kategori" value={f.categoryId} onChange={set("categoryId")}><option value="">Semua</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</SelectField>
        <SelectField label="Format" value={f.format} onChange={set("format")}><option value="xlsx">Excel (.xlsx)</option><option value="csv">CSV (.csv)</option></SelectField>
      </div>
      <Button className="mt-4" loading={busy} onClick={run}><FileSpreadsheet className="size-4" aria-hidden="true" />Unduh</Button>
    </Card>
  );
}

export function ImportExportPage() {
  return (
    <>
      <PageHeader title="Impor & Ekspor" description="Pindahkan data dari Excel, atau simpan salinan datamu." />
      <div className="grid gap-4 md:gap-6 xl:grid-cols-[3fr_2fr]"><ImportCard /><ExportCard /></div>
    </>
  );
}
