import { format } from "date-fns";
import { PiggyBank } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/progress-bar";
import { formatMonth, formatRupiah } from "@/lib/format";
import { useBudgets } from "@/lib/queries";

const badge = { SAFE: ["success", "Aman"], WARNING: ["warning", "Hampir habis"], OVER: ["danger", "Melebihi"] } as const;

export function BudgetsPage() {
  const now = new Date();
  const { data = [] } = useBudgets(format(now, "yyyy-MM"));
  return (
    <>
      <PageHeader title="Anggaran" description={formatMonth(now)} />
      {data.length === 0 ? (
        <Card><EmptyState icon={PiggyBank} title="Belum ada anggaran" description="Form pengaturan anggaran per kategori menyusul. API-nya sudah tersedia (PUT /budgets)." /></Card>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {data.map((b) => (
            <li key={b.id}><Card className="space-y-2">
              <div className="flex items-center justify-between"><span className="font-semibold">{b.category.name}</span><Badge tone={badge[b.status][0]}>{badge[b.status][1]}</Badge></div>
              <ProgressBar percent={b.percent} label={`Anggaran ${b.category.name}`} />
              <p className="money text-sm text-slate-600">{formatRupiah(b.spent)} dari {formatRupiah(b.limit)} · sisa {formatRupiah(b.remaining)}</p>
            </Card></li>
          ))}
        </ul>
      )}
    </>
  );
}
