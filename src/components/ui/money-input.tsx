import { forwardRef, useId } from "react";
import { cn } from "@/lib/cn";

interface Props {
  value: string; onChange: (digits: string) => void; label?: string; error?: string; autoFocus?: boolean;
}

/** Input nominal: tampil "1.250.000", nilai internal "1250000" (hanya digit). */
export const MoneyInput = forwardRef<HTMLInputElement, Props>(function MoneyInput(
  { value, onChange, label = "Nominal", error, autoFocus }, ref) {
  const id = useId();
  const shown = value ? Number(value).toLocaleString("id-ID") : "";
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-slate-900">
        {label} <span className="text-danger-600" aria-hidden="true">*</span>
      </label>
      <div className={cn(
        "flex items-center gap-2 rounded-lg border bg-white px-3 shadow-xs focus-within:border-primary-600 focus-within:ring-2 focus-within:ring-primary-500/30",
        error ? "border-danger-600" : "border-slate-300")}>
        <span className="text-lg font-medium text-slate-600">Rp</span>
        <input ref={ref} id={id} inputMode="numeric" autoComplete="off" placeholder="0" autoFocus={autoFocus}
          aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined}
          value={shown}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 15))}
          className="money h-14 w-full bg-transparent text-right text-2xl font-bold text-slate-900 outline-none placeholder:text-slate-300" />
      </div>
      {error && <p id={`${id}-err`} role="alert" className="text-sm text-danger-600">{error}</p>}
    </div>
  );
});
