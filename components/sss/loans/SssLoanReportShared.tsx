import type { ReactNode } from "react";

export type SssLoanReportMobileEntry = {
  id: number | string;
  employeeName: string;
  employeeSssNumber?: string | null;
  details: string[];
  amounts: { label: string; value: string }[];
};

export function SssLoanReportDetailsSection({
  title,
  children,
}: {
  title: "Report Details" | "Payment Details";
  children: ReactNode;
}) {
  return (
    <section className="sss-loan-report-details-section space-y-2">
      <h3 className="sss-loan-report-details-heading text-sm font-bold text-slate-900">{title}</h3>
      {children}
    </section>
  );
}

export function SssLoanReportMobileList({
  ariaLabel,
  entries,
}: {
  ariaLabel: string;
  entries: SssLoanReportMobileEntry[];
}) {
  return (
    <ul aria-label={ariaLabel} className="sss-loan-report-mobile-list divide-y divide-slate-100 sm:hidden">
      {entries.map((entry) => (
        <li key={entry.id} className="flex items-center justify-between gap-4 px-4 py-3.5">
          <div className="min-w-0">
            <p className="break-words text-sm font-semibold text-slate-900">{entry.employeeName}</p>
            {entry.employeeSssNumber && (
              <p className="mt-1 break-words font-mono text-[11px] font-medium text-slate-700">{entry.employeeSssNumber}</p>
            )}
            {entry.details.map((detail) => (
              <p key={detail} className="mt-1 break-words text-[11px] text-slate-700">{detail}</p>
            ))}
          </div>
          <div className="shrink-0 space-y-2 text-right">
            {entry.amounts.map(({ label, value }) => (
              <div key={label}>
                <p className="text-[11px] font-medium text-slate-700">{label}</p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-900">{value}</p>
              </div>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}
