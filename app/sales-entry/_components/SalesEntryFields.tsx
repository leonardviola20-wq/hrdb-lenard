import { useState } from "react";
import type { ReactNode } from "react";

export const salesEntryCardClass = "space-y-3 rounded-lg border border-slate-200 bg-white p-3";
export const salesEntryColumnRowClass = "grid grid-cols-2 items-center gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.2fr)]";
export const salesEntryPairRowClass = "grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] items-center gap-3";
export const salesEntryColumnLabelClass = "min-w-0 text-sm font-semibold text-slate-700";
export const salesEntryControlClass = "h-10 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-right text-sm tabular-nums text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";
export const salesEntryTotalLabelClass = "min-w-0 text-base font-semibold text-slate-700";
export const salesEntryTotalValueClass = "min-w-0 break-words text-right text-lg font-bold tabular-nums text-slate-900";
export const salesEntryMoneyFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
export const salesEntryPlainNumberFormatter = salesEntryMoneyFormatter;

function parseSalesEntryMoney(value: string) {
  const parsed = Number(value.replace(/,/g, ""));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export function SalesEntrySection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="border-b border-slate-200 pb-2 text-base font-semibold text-slate-900">{title}</h3>
      {children}
    </section>
  );
}

export function SalesEntryDateField({
  id,
  label,
  value,
  onChange,
  trailing,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  trailing?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <label htmlFor={id} className="text-sm font-semibold text-slate-700">{label}</label>
      <input
        id={id}
        type="date"
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-44 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
      />
      {trailing && <div className="ml-auto flex items-center gap-3">{trailing}</div>}
    </div>
  );
}

export function SalesEntryColumnMoneyField({
  id,
  label,
  value,
  onChange,
  className,
  labelClassName,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  className?: string;
  labelClassName?: string;
}) {
  return (
    <>
      <label htmlFor={id} className={`${salesEntryColumnLabelClass}${labelClassName ? ` ${labelClassName}` : ""}`}>{label}</label>
      <SalesEntryMoneyInput id={id} value={value} onChange={onChange} className={className} />
    </>
  );
}

export function SalesEntryMoneyInput({
  id,
  value,
  onChange,
  className,
}: {
  id: string;
  value: number;
  onChange: (value: number) => void;
  className?: string;
}) {
  const [draftValue, setDraftValue] = useState<string | null>(null);
  const displayValue = draftValue ?? salesEntryMoneyFormatter.format(value);

  return (
    <input
      id={id}
      type="text"
      inputMode="decimal"
      value={displayValue}
      placeholder="0.00"
      onFocus={() => {
        setDraftValue(value ? String(value) : "");
      }}
      onChange={(event) => {
        const nextValue = event.target.value.replace(/,/g, "");
        if (!/^\d*\.?\d{0,2}$/.test(nextValue)) return;
        setDraftValue(nextValue);
        onChange(parseSalesEntryMoney(nextValue));
      }}
      onBlur={() => {
        const nextValue = parseSalesEntryMoney(draftValue ?? displayValue);
        setDraftValue(null);
        onChange(nextValue);
      }}
      className={className ? `${salesEntryControlClass} ${className}` : salesEntryControlClass}
    />
  );
}

function SalesEntryCountInput({
  id,
  value,
  onChange,
  className,
}: {
  id: string;
  value: number;
  onChange: (value: number) => void;
  className?: string;
}) {
  return (
    <input
      id={id}
      type="text"
      inputMode="numeric"
      value={value || ""}
      placeholder="0"
      onChange={(event) => {
        if (!/^\d*$/.test(event.target.value)) return;
        onChange(Number(event.target.value) || 0);
      }}
      className={className ? `${salesEntryControlClass} ${className}` : salesEntryControlClass}
    />
  );
}

export function SalesEntryColumnCountField({
  id,
  label,
  value,
  onChange,
  className,
  labelClassName,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  className?: string;
  labelClassName?: string;
}) {
  return (
    <>
      <label htmlFor={id} className={`${salesEntryColumnLabelClass}${labelClassName ? ` ${labelClassName}` : ""}`}>{label}</label>
      <SalesEntryCountInput id={id} value={value} onChange={onChange} className={className} />
    </>
  );
}

export function SalesEntryColumnReadOnlyValue({
  label,
  value,
  emphasized = true,
  labelClassName,
  valueClassName,
}: {
  label: string;
  value: string;
  emphasized?: boolean;
  labelClassName?: string;
  valueClassName?: string;
}) {
  return (
    <>
      <span className={`${emphasized ? salesEntryTotalLabelClass : salesEntryColumnLabelClass}${labelClassName ? ` ${labelClassName}` : ""}`}>{label}</span>
      <span className={`${emphasized ? salesEntryTotalValueClass : "min-w-0 break-words text-right text-sm font-semibold tabular-nums text-slate-900"}${valueClassName ? ` ${valueClassName}` : ""}`}>{value}</span>
    </>
  );
}
