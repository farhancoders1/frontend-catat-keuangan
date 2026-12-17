import { BarChart3, FileSpreadsheet, Settings, type LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-context";
import { Link } from "react-router-dom";

function Soon({ title, icon, description }: { title: string; icon: LucideIcon; description: string }) {
  return (
    <>
      <PageHeader title={title} />
      <Card><EmptyState icon={icon} title="Segera hadir" description={description} /></Card>
    </>
  );
}

export const ReportsPage = () => <Soon title="Laporan" icon={BarChart3} description="Laporan bulanan/tahunan lengkap menyusul. Ringkasan bulan ini sudah ada di Dashboard." />;
export const ImportExportPage = () => <Soon title="Impor & Ekspor" icon={FileSpreadsheet} description="Impor dari Excel dan ekspor CSV/XLSX akan hadir di fase 3 (lihat PRD F7)." />;

export function SettingsPage() {
  const { user } = useAuth();
  return (
    <>
      <PageHeader title="Pengaturan" />
      <Card className="space-y-1"><p className="font-medium">{user?.name}</p><p className="text-sm text-slate-600">{user?.email}</p>
        <p className="pt-3 text-sm text-slate-600">Ubah profil dan password menyusul (API sudah tersedia).</p></Card>
    </>
  );
}

export function NotFoundPage() {
  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <EmptyState icon={Settings} title="Halaman tidak ditemukan" description="Alamat yang Anda tuju tidak ada." action={<Link to="/"><Button>Kembali ke dashboard</Button></Link>} />
    </div>
  );
}
