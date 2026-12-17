import { makePeriod, PERIOD_LABELS, type Period, type PeriodKey } from "@/lib/period";

const control = "h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm shadow-xs focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500/30";

export function PeriodPicker({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="sr-only" htmlFor="periode">Periode</label>
      <select id="periode" className={control} value={value.key}
        onChange={(e) => onChange(makePeriod(e.target.value as PeriodKey, value))}>
        {(Object.keys(PERIOD_LABELS) as PeriodKey[]).map((k) => <option key={k} value={k}>{PERIOD_LABELS[k]}</option>)}
      </select>
      {value.key === "custom" && (
        <>
          <label className="sr-only" htmlFor="p-from">Dari tanggal</label>
          <input id="p-from" type="date" className={control} value={value.from} max={value.to}
            onChange={(e) => e.target.value && onChange({ ...value, from: e.target.value })} />
          <span className="text-sm text-slate-600" aria-hidden="true">–</span>
          <label className="sr-only" htmlFor="p-to">Sampai tanggal</label>
          <input id="p-to" type="date" className={control} value={value.to} min={value.from}
            onChange={(e) => e.target.value && onChange({ ...value, to: e.target.value })} />
        </>
      )}
    </div>
  );
}
