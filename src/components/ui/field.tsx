import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/cn";

const control =
  "h-11 w-full rounded-lg border bg-white px-3 text-base text-slate-900 shadow-xs placeholder:text-slate-400 md:h-10 md:text-sm " +
  "focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500/30";

type FieldProps = { label: string; error?: string; hint?: string; required?: boolean };

function Wrapper({ id, label, error, hint, required, children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-slate-900">
        {label}{required && <span className="text-danger-600" aria-hidden="true"> *</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-err`} role="alert" className="text-sm text-danger-600">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-slate-600">{hint}</p>
      ) : null}
    </div>
  );
}

export const TextField = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & FieldProps>(
  function TextField({ label, error, hint, required, className, ...rest }, ref) {
    const id = useId();
    return (
      <Wrapper {...{ id, label, error, hint, required }}>
        <input ref={ref} id={id} required={required} aria-invalid={!!error}
          aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
          className={cn(control, error ? "border-danger-600" : "border-slate-300", className)} {...rest} />
      </Wrapper>
    );
  },
);

export const SelectField = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & FieldProps>(
  function SelectField({ label, error, hint, required, className, children, ...rest }, ref) {
    const id = useId();
    return (
      <Wrapper {...{ id, label, error, hint, required }}>
        <select ref={ref} id={id} required={required} aria-invalid={!!error}
          aria-describedby={error ? `${id}-err` : undefined}
          className={cn(control, error ? "border-danger-600" : "border-slate-300", className)} {...rest}>
          {children}
        </select>
      </Wrapper>
    );
  },
);
