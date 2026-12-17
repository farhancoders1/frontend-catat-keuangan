import { cn } from "@/lib/cn";

export interface Segment<T extends string> { value: T; label: string; active: string }

export function SegmentedControl<T extends string>({ value, onChange, options, label }: {
  value: T; onChange: (v: T) => void; options: Segment<T>[]; label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-flow-col auto-cols-fr rounded-lg bg-slate-100 p-1">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn("h-9 rounded-md text-sm font-medium transition-colors",
            value === o.value ? `${o.active} shadow-xs` : "text-slate-600 hover:text-slate-900")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
