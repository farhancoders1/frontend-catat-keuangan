import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { Transaction } from "@/lib/types";
import { TransactionFormModal } from "./transaction-form";

interface QuickAdd { open: () => void; edit: (tx: Transaction) => void }
const Ctx = createContext<QuickAdd>({ open: () => undefined, edit: () => undefined });
export const useQuickAdd = () => useContext(Ctx);

export function QuickAddProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ open: boolean; editing: Transaction | null }>({ open: false, editing: null });
  const value = useMemo<QuickAdd>(() => ({
    open: () => setState({ open: true, editing: null }),
    edit: (tx) => setState({ open: true, editing: tx }),
  }), []);
  return (
    <Ctx.Provider value={value}>
      {children}
      <TransactionFormModal open={state.open} editing={state.editing} onClose={() => setState((s) => ({ ...s, open: false }))} />
    </Ctx.Provider>
  );
}
