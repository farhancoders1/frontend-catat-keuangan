import { createContext, useContext, useState, type ReactNode } from "react";
import { TransactionFormModal } from "./transaction-form";

const Ctx = createContext<{ open: () => void }>({ open: () => undefined });
export const useQuickAdd = () => useContext(Ctx);

export function QuickAddProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Ctx.Provider value={{ open: () => setOpen(true) }}>
      {children}
      <TransactionFormModal open={open} onClose={() => setOpen(false)} />
    </Ctx.Provider>
  );
}
