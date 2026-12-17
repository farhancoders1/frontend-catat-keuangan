import { ArrowLeftRight, CircleDollarSign } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatSigned } from "@/lib/format";
import type { Transaction } from "@/lib/types";

const amountColor = { INCOME: "text-income-700", EXPENSE: "text-expense-600", TRANSFER: "text-slate-900" } as const;

export function TransactionItem({ tx }: { tx: Transaction }) {
  const color = tx.category?.color ?? "#0284C7";
  const title = tx.type === "TRANSFER" ? `Transfer ke ${tx.toWallet?.name ?? "-"}` : (tx.category?.name ?? "Tanpa kategori");
  return (
    <li className="flex items-center gap-3 py-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: `${color}26`, color }}>
        {tx.type === "TRANSFER" ? <ArrowLeftRight className="size-5" aria-hidden="true" /> : <CircleDollarSign className="size-5" aria-hidden="true" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-900">{title}</p>
        <p className="truncate text-xs text-slate-600">{[tx.note, tx.wallet.name].filter(Boolean).join(" · ")}</p>
      </div>
      <p className={cn("money shrink-0 text-sm font-semibold", amountColor[tx.type])}>{formatSigned(tx.amount, tx.type)}</p>
    </li>
  );
}
