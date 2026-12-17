import { PageHeader } from "@/components/layout/page-header";
import { Card, CardTitle } from "@/components/ui/card";
import { useCategories } from "@/lib/queries";

export function CategoriesPage() {
  const { data = [] } = useCategories();
  const groups = [["EXPENSE", "Pengeluaran"], ["INCOME", "Pemasukan"]] as const;
  return (
    <>
      <PageHeader title="Kategori" description="Kategori bawaan sudah disiapkan. Pengelolaan (tambah/ubah/arsip) menyusul." />
      <div className="grid gap-4 md:grid-cols-2">
        {groups.map(([type, label]) => (
          <Card key={type}>
            <CardTitle>{label}</CardTitle>
            <ul className="mt-3 space-y-2">
              {data.filter((c) => c.type === type).map((c) => (
                <li key={c.id} className="flex items-center gap-2 text-sm">
                  <span className="size-3 rounded-full" style={{ backgroundColor: c.color ?? "#64748b" }} aria-hidden="true" />{c.name}
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </>
  );
}
