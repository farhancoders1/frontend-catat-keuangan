import { cn } from "@/lib/cn";

const tones = {
  success: "bg-income-50 text-income-700",
  warning: "bg-warning-50 text-warning-700",
  danger: "bg-expense-50 text-expense-700",
  neutral: "bg-slate-100 text-slate-700",
};

export function Badge({ tone = "neutral", children }: { tone?: keyof typeof tones; children: React.ReactNode }) {
  return <span className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium", tones[tone])}>{children}</span>;
}
