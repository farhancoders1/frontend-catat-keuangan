import { cn } from "@/lib/cn";

/** Warna otomatis: <80% aman, 80–100% hampir habis, >100% melebihi. */
export function ProgressBar({ percent, label }: { percent: number; label: string }) {
  const color = percent > 100 ? "bg-danger-600" : percent >= 80 ? "bg-warning-500" : "bg-success-600";
  return (
    <div
      role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100}
      aria-valuenow={Math.min(percent, 100)}
      className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
    >
      <div className={cn("h-full rounded-full transition-[width] duration-300 ease-standard", color)}
        style={{ width: `${Math.min(percent, 100)}%` }} />
    </div>
  );
}
