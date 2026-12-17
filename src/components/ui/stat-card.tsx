import { cn } from "@/lib/cn";
import { formatRupiah, formatSigned } from "@/lib/format";
import { Card } from "./card";

type Tone = "neutral" | "income" | "expense";
const tones: Record<Tone, string> = {
  neutral: "text-slate-900",
  income: "text-income-700",
  expense: "text-expense-600",
};

export function StatCard({ label, value, tone = "neutral", signed }: {
  label: string; value: string | number; tone?: Tone; signed?: "INCOME" | "EXPENSE";
}) {
  return (
    <Card className="p-4">
      <p className="text-xs font-medium text-slate-600">{label}</p>
      <p className={cn("money mt-1 text-xl leading-8 font-bold whitespace-nowrap xl:text-2xl", tones[tone])}>
        {signed ? formatSigned(value, signed) : formatRupiah(value)}
      </p>
    </Card>
  );
}
