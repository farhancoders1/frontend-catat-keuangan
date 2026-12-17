import { CheckCircle2, Info, XCircle } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type Tone = "success" | "error" | "info";
interface ToastItem { id: number; message: string; tone: Tone; action?: { label: string; onClick: () => void } }
interface Opts { tone?: Tone; action?: ToastItem["action"]; duration?: number }

const Ctx = createContext<(message: string, opts?: Opts) => void>(() => undefined);
export const useToast = () => useContext(Ctx);

const icons = { success: CheckCircle2, error: XCircle, info: Info };
const colors = { success: "text-success-600", error: "text-danger-600", info: "text-info-600" };

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);
  const dismiss = useCallback((id: number) => setItems((l) => l.filter((t) => t.id !== id)), []);
  const push = useCallback((message: string, opts: Opts = {}) => {
    const id = ++seq.current;
    setItems((l) => [...l.slice(-2), { id, message, tone: opts.tone ?? "success", action: opts.action }]);
    setTimeout(() => dismiss(id), opts.duration ?? (opts.action ? 8000 : 5000));
  }, [dismiss]);
  const value = useMemo(() => push, [push]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 bottom-36 z-[60] flex flex-col items-center gap-2 lg:inset-x-auto lg:right-6 lg:bottom-6 lg:items-end">
        {items.map((t) => {
          const Icon = icons[t.tone];
          return (
            <div key={t.id} role={t.tone === "error" ? "alert" : "status"}
              className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-md">
              <Icon className={cn("size-5 shrink-0", colors[t.tone])} aria-hidden="true" />
              <p className="flex-1 text-sm text-slate-900">{t.message}</p>
              {t.action && (
                <button className="text-sm font-semibold text-primary-600 hover:underline"
                  onClick={() => { t.action!.onClick(); dismiss(t.id); }}>{t.action.label}</button>
              )}
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}
