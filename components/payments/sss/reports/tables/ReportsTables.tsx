"use client";

import { ChevronDownIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { getSssContributionBracketForYear } from "@/lib/sssContributionTable";
import { sssReportLoanEntryReferenceKey } from "@/lib/sssReportLoanEntry";
import { sumSssContributionReportTotals } from "@/lib/sssReportHelpers";
import { SssLoanReportDetailsSection, SssLoanReportMobileList } from "@/components/payments/sss/loans/SssLoanReportShared";
import { Info, MoneyInput } from "../shared/SmallComponents";
import { formatLoanDateMdy, formatMoney, monthEnd, monthNames } from "../shared/format";
import { DraftsMenu as DraftsMenuPopover } from "../page/DraftsMenu";
import type { DraftEntry, DraftFormState, Employer, PaymentKind, Report, SavedEntry, SssReportDraft } from "../shared/types";

/**
 * Saved reports key rows by entry id; draft rows (adapted through draftAsRow) carry no id yet,
 * so fall back to the loan id or employee + position to keep every row keyed.
 */
function savedEntryKey(entry: SavedEntry, index: number) {
  if (typeof entry.id === "number" && Number.isFinite(entry.id)) return `entry-${entry.id}`;
  if (entry.loanId) return `loan-${entry.loanId}`;
  if (entry.sssLoanId != null) return `loan-${entry.sssLoanId}`;
  return `row-${entry.employeeId}-${index}`;
}

/** Saved-drafts control shared by the reports panel and the SSS payments list. */
export function DraftsMenu(props: {
  visibleReportDrafts: SssReportDraft[];
  draftMenuOpen: boolean;
  setDraftMenuOpen: (open: boolean) => void;
  kind: PaymentKind;
  /** Report employers used to label drafts; `employees` is optional for summary-only lists. */
  employers: Array<Pick<Employer, "id" | "name">>;
  saving: boolean;
  resumeReportDraft: (draft: SssReportDraft) => void;
  deleteReportDraft: (draft: SssReportDraft) => void;
  /** Opens the popup to the right edge (reports panel) or the left edge (payments toolbar). */
  align?: "left" | "right";
}) {
  return <DraftsMenuPopover {...props} />;
}

export function EntriesTable({
  kind, draftYear, entries, employeeTotal, updateLoanEntry, removeEntry, setRangePickerTarget,
}: {
  kind: PaymentKind;
  draftYear: string;
  entries: DraftEntry[];
  employeeTotal: (entry: DraftEntry, year: number) => number;
  updateLoanEntry: (loanKey: string, changes: Partial<DraftEntry>) => void;
  removeEntry: (index: number, entry: DraftEntry) => void;
  setRangePickerTarget: (target: number) => void;
}) {
  const bracketFor = (msc: number | null) => (msc ? getSssContributionBracketForYear(Number(draftYear), msc) : null);
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <table className="w-full table-fixed text-left text-xs">
        <thead className="sticky top-0 z-10 bg-white text-[10px] uppercase tracking-wide text-slate-500"><tr><th className="break-words w-[5%] px-1.5 py-3 text-center font-semibold">#</th><th className={`${kind === "CONTRIBUTION" ? "w-[25%]" : "w-[19%]"} break-words px-2 py-2 font-semibold`}>Name</th>{kind === "CONTRIBUTION" ? <><th className="break-words w-[14%] px-1.5 py-2 font-semibold">SS Number</th><th className="break-words w-[18%] px-1.5 py-2 font-semibold">MSC</th><th className="break-words w-[11%] px-1.5 py-2 text-right font-semibold">SS</th><th className="break-words w-[8%] px-1.5 py-2 text-right font-semibold">EC</th><th className="break-words w-[14%] px-1.5 py-2 text-right font-semibold">Total Contribution</th></> : <><th className="break-words w-[16%] px-1.5 py-2 font-semibold">SS Number</th><th className="break-words w-[23%] px-1.5 py-2 font-semibold">Loan Account Number</th><th className="break-words w-[23%] px-1.5 py-2 font-semibold">Loan Amount Due</th><th className="break-words w-[14%] px-1.5 py-2 text-right font-semibold">Total</th></>}<th className="break-words w-[4%] px-1 py-3"><span className="sr-only">Remove</span></th></tr></thead>
        <tbody className="divide-y divide-slate-100">
          {entries.map((entry, index) => {
            const bracket = bracketFor(entry.monthlySalaryCredit);
            const loanKey = sssReportLoanEntryReferenceKey(entry);
            return <tr key={kind === "LOAN" ? loanKey ?? `${entry.employeeId}-${index}` : entry.employeeId}>
              <td className="px-1.5 py-2 text-center font-medium text-slate-600">{index + 1}</td>
              <td className="px-2 py-2"><span className="font-semibold text-slate-800">{entry.employeeName}</span></td>
              {kind === "CONTRIBUTION" ? <><td className="px-1.5 py-2 font-mono text-slate-700">{entry.employeeSssNumber || "—"}</td><td className="px-3 py-2"><button type="button" aria-label={`Choose compensation range for ${entry.employeeName}`} onClick={() => setRangePickerTarget(entry.employeeId)} className="flex h-9 w-full min-w-0 items-center justify-between gap-1 rounded-md border border-slate-300 bg-white px-1.5 text-left text-xs font-semibold text-slate-900 hover:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"><span className="min-w-0 break-words">{bracket ? formatMoney(bracket.monthlySalaryCredit) : "Select range"}</span><ChevronDownIcon className="h-3 w-3 shrink-0 text-slate-600" /></button></td><td className="px-1.5 py-2 text-right font-semibold text-slate-900">{bracket ? formatMoney(bracket.employerSs + bracket.employerMpf + bracket.employeeSs + bracket.employeeMpf) : "—"}</td><td className="px-1.5 py-2 text-right font-medium text-slate-900">{bracket ? formatMoney(bracket.ec) : "—"}</td><td className="px-1.5 py-2 text-right font-bold text-slate-950">{bracket ? formatMoney(bracket.total) : "—"}</td></> : <><td className="px-1.5 py-2 font-mono text-slate-700">{entry.employeeSssNumber || "—"}</td><td className="px-1.5 py-2 font-mono text-slate-700">{entry.loanAccountNumber || "—"}</td><td className="px-1.5 py-2"><MoneyInput value={entry.loanAmount} disabled={!loanKey} onChange={(value) => loanKey && updateLoanEntry(loanKey, { loanAmount: value })} /></td><td className="px-1.5 py-2 text-right font-bold text-slate-800">{employeeTotal(entry, Number(draftYear)) ? formatMoney(employeeTotal(entry, Number(draftYear))) : "—"}</td></>}
              <td className="px-2 py-2"><button type="button" onClick={() => removeEntry(index, entry)} aria-label={`Remove ${entry.employeeName}${kind === "LOAN" ? ` loan ${entry.loanAccountNumber ?? ""}` : ""}`} className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><XMarkIcon className="h-4 w-4" /></button></td>
            </tr>;
          })}
          {entries.length === 0 && <tr><td colSpan={kind === "CONTRIBUTION" ? 8 : 7} className="px-4 py-8 text-center text-sm text-slate-400">No employee entries yet. Use Add Prev, Add All, or Add Entry above.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

export function ReportPreview({
  kind, employer, draft, entries, year,
}: {
  kind: PaymentKind;
  employer: Employer | null;
  draft: DraftFormState;
  entries: DraftEntry[];
  year: number;
}) {
  const employerLabel = employer?.name || "Employer not selected";
  return <div className="space-y-5">
    <div className="flex flex-wrap justify-between gap-4 border-b border-slate-200 pb-4"><div><p className="text-xs font-bold uppercase tracking-wide text-blue-700">SSS {kind === "CONTRIBUTION" ? "Contribution" : "Loan"} Report</p><h3 className="mt-1 text-xl font-bold text-slate-900">{employerLabel}</h3><p className="mt-1 text-sm text-slate-600">{employer?.longAddress || employer?.shortAddress || "Address not set"}</p><p className="text-sm text-slate-600">Employer SSS Number: {employer?.sss || "Not set"}</p></div><div className="text-sm text-slate-700 sm:text-right"><p><span className="text-slate-500">PRN:</span> <span className="font-mono font-semibold text-slate-900">{draft.prn}</span></p><p className="mt-1"><span className="text-slate-500">Applicable Period:</span> <strong className="text-slate-900">{monthNames[Number(draft.month) - 1]} {draft.year}</strong></p><p className="mt-1 text-slate-600">Applicable date: {monthEnd(Number(draft.month), Number(draft.year))}</p></div></div>
    <div className="overflow-x-auto"><table className="min-w-[940px] w-full text-left text-xs"><thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500"><tr><th className="w-12 px-3 py-2.5 text-center">#</th><th className="px-3 py-2.5">Name</th>{kind === "CONTRIBUTION" ? <><th className="px-3 py-2.5">SS Number</th><th className="px-3 py-2.5">MSC</th><th className="px-3 py-2.5 text-right">SS</th><th className="px-3 py-2.5 text-right">EC</th><th className="px-3 py-2.5 text-right">Total Contribution</th></> : <><th className="px-3 py-2.5">SS Number</th><th className="px-3 py-2.5 text-right">Loan Amount Due</th><th className="px-3 py-2.5 text-right">Total</th></>}</tr></thead><tbody className="divide-y divide-slate-100">{entries.map((entry, index) => { const bracket = getSssContributionBracketForYear(year, Number(entry.monthlySalaryCredit)); const ss = bracket ? bracket.employerSs + bracket.employerMpf + bracket.employeeSs + bracket.employeeMpf : 0; return <tr key={kind === "LOAN" ? entry.sssLoanId ?? `${entry.employeeId}-${index}` : entry.employeeId}><td className="px-3 py-2.5 text-center text-slate-600">{index + 1}</td><td className="px-3 py-2.5 font-medium text-slate-800">{entry.employeeName}</td>{kind === "CONTRIBUTION" ? <><td className="px-3 py-2.5 font-mono text-slate-800">{entry.employeeSssNumber || "—"}</td><td className="px-3 py-2.5 text-sm font-semibold text-slate-900">{bracket ? formatMoney(bracket.monthlySalaryCredit) : "—"}</td><td className="px-3 py-2.5 text-right font-medium text-slate-900">{bracket ? formatMoney(ss) : "—"}</td><td className="px-3 py-2.5 text-right font-medium text-slate-900">{bracket ? formatMoney(bracket.ec) : "—"}</td><td className="px-3 py-2.5 text-right font-bold text-slate-950">{bracket ? formatMoney(ss + bracket.ec) : "—"}</td></> : <><td className="px-3 py-2.5 font-mono text-slate-800">{entry.employeeSssNumber || "—"}</td><td className="px-3 py-2.5 text-right font-medium text-slate-800">{formatMoney(entry.loanAmount)}</td><td className="px-3 py-2.5 text-right font-semibold text-slate-900">{formatMoney(entry.loanAmount)}</td></>}</tr>; })}</tbody></table></div>
    <div className="sticky bottom-0 z-20 flex flex-wrap justify-between gap-2 border-t border-slate-200 bg-white/95 py-3 text-sm text-slate-700 backdrop-blur"><span>Employee Count: <strong className="text-slate-950">{entries.length}</strong></span><span>Generated Amount Due: <strong className="text-slate-950">{formatMoney(draft.amountDue)}</strong></span></div>
  </div>;
}

function InlineReportInfo({
  label,
  value,
  className = "",
  valueClassName = "font-medium",
}: {
  label: string;
  value: string | null;
  className?: string;
  valueClassName?: string;
}) {
  return (
    <div className={`sss-contribution-inline-info grid min-w-0 grid-cols-[7rem_minmax(0,1fr)] items-baseline gap-x-2 ${className}`}>
      <span className="shrink-0 text-xs font-semibold text-slate-700">{label}</span>
      {" "}
      <span className={`min-w-0 break-words text-sm text-slate-900 ${valueClassName}`}>{value || "—"}</span>
    </div>
  );
}

export function ReportSavedView({ report }: { report: Report }) {
  const isContribution = report.kind === "CONTRIBUTION";
  const contributionTotals = isContribution
    ? sumSssContributionReportTotals(report.entries)
    : { ssCents: 0, ecCents: 0 };
  return <div className="space-y-5">
    <div className={`grid ${isContribution ? "sss-contribution-report-details gap-3 rounded-xl border border-slate-200 bg-white p-3 lg:grid-cols-2" : "sss-loan-report-details gap-3 rounded-xl border border-slate-200 bg-white p-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"}`}>
      {isContribution ? (
        <section className="space-y-2">
          <h3 className="text-sm font-bold text-slate-900">Report Details</h3>
          <div className="grid gap-y-2 sm:grid-cols-2">
            <InlineReportInfo label="Month:" value={`${monthNames[report.applicableMonth - 1]} ${report.applicableYear}`} className="sm:row-start-1 sm:col-start-1 sss-contribution-print-left-result" />
            <InlineReportInfo label="PRN:" value={report.prn} className="sm:row-start-2 sm:col-start-1 sss-contribution-print-left-result" />
            <InlineReportInfo label="SS:" value={formatMoney(contributionTotals.ssCents / 100)} className="sm:row-start-1 sm:col-start-2" valueClassName="text-right" />
            <InlineReportInfo label="EC:" value={formatMoney(contributionTotals.ecCents / 100)} className="sm:row-start-2 sm:col-start-2" valueClassName="text-right" />
            <InlineReportInfo
              label="Amount Due:"
              value={formatMoney(report.amountDue)}
              className="sm:row-start-3 sm:col-start-2"
              valueClassName="text-right font-bold tabular-nums"
            />
          </div>
        </section>
      ) : (
        <SssLoanReportDetailsSection title="Report Details">
          <div className="grid gap-y-2 sm:grid-cols-1">
            <InlineReportInfo label="Month:" value={`${monthNames[report.applicableMonth - 1]} ${report.applicableYear}`} className="sm:row-start-1 sm:col-start-1" />
            <InlineReportInfo label="PRN:" value={report.prn} className="sm:row-start-2 sm:col-start-1" />
            <InlineReportInfo
              label="Amount Due:"
              value={formatMoney(report.amountDue)}
              className="sm:row-start-3 sm:col-start-1 sss-loan-report-amount-due"
              valueClassName="text-left font-bold tabular-nums"
            />
          </div>
        </SssLoanReportDetailsSection>
      )}
      <div className={`hidden border-t border-slate-200 sm:block ${isContribution ? "pt-3 lg:border-l lg:border-t-0 lg:pl-3 lg:pt-0" : "pt-3 lg:border-l lg:border-t-0 lg:pl-3 lg:pt-0"}`}>
        <SssLoanReportDetailsSection title="Payment Details">
          <div className="grid gap-y-2 sm:grid-cols-2">
            {isContribution ? (
              <>
              <InlineReportInfo label="Pay Date:" value={formatLoanDateMdy(report.payDate)} className="sm:row-start-1 sm:col-start-1 sss-contribution-print-left-result" />
              <InlineReportInfo label="Ref#:" value={report.transactionReference} className="sm:row-start-1 sm:col-start-2" valueClassName="text-right font-medium" />
              <InlineReportInfo label="Pay Type:" value={report.paymentType} className="sm:row-start-2 sm:col-start-1 sss-contribution-print-left-result" />
              <InlineReportInfo label="Branch:" value={report.sssBranch} className="sm:row-start-2 sm:col-start-2" valueClassName="text-right font-medium" />
              <InlineReportInfo
                label="Amount Paid:"
                value={report.amountPaid ? formatMoney(report.amountPaid) : "—"}
                className="sm:row-start-3 sm:col-start-2"
                valueClassName="text-right font-bold tabular-nums"
              />
              </>
            ) : (
              <>
              <InlineReportInfo label="Pay Date:" value={formatLoanDateMdy(report.payDate)} className="sm:row-start-1 sm:col-start-1" />
              <InlineReportInfo label="Ref#:" value={report.transactionReference} className="sm:row-start-1 sm:col-start-2" valueClassName="text-right font-medium" />
              <InlineReportInfo label="Pay Type:" value={report.paymentType} className="sm:row-start-2 sm:col-start-1" />
              <InlineReportInfo label="Branch:" value={report.sssBranch} className="sm:row-start-2 sm:col-start-2" valueClassName="text-right" />
              <InlineReportInfo
                label="Amount Paid:"
                value={report.amountPaid ? formatMoney(report.amountPaid) : "—"}
                className="sm:row-start-3 sm:col-start-2"
                valueClassName="text-right font-bold tabular-nums"
              />
              </>
            )}
          </div>
        </SssLoanReportDetailsSection>
      </div>
      {!isContribution && <div className="sss-loan-report-mobile-summary grid gap-2 border-t border-slate-300 bg-slate-50 px-3 py-2 sm:hidden">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-slate-700">Loan Entries</span>
          <span className="text-xs font-bold tabular-nums text-slate-900">{report.entries.length}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-slate-700">Amount Paid</span>
          <span className="text-xs font-bold tabular-nums text-slate-900">{report.amountPaid ? formatMoney(report.amountPaid) : "Not entered"}</span>
        </div>
      </div>}
    </div>
    <div className={`overflow-x-auto rounded-xl border border-slate-200 ${isContribution ? "sss-contribution-report-table sss-contribution-saved-table" : "sss-loan-report-table sss-loan-payment-report-table"}`}>
      <table className="hidden min-w-full w-full table-fixed text-left text-xs sm:min-w-[940px] sm:table">
        <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-700">
          <tr>
            {isContribution ? (
              <>
                <th className="hidden w-12 px-3 py-2.5 text-center sm:table-cell">#</th>
                <th className="w-[70%] px-3 py-2.5 sm:w-auto">Name</th>
                <th className="hidden px-3 py-2.5 sm:table-cell">SS Number</th>
                <th className="hidden px-3 py-2.5 text-right sm:table-cell">SS</th>
                <th className="hidden px-3 py-2.5 text-right sm:table-cell">EC</th>
                <th className="hidden px-3 py-2.5 text-right sm:table-cell">Total Contribution</th>
              </>
            ) : (
              <>
                <th className="hidden w-[15%] px-3 py-2.5 sm:table-cell">SSS Number</th>
                <th className="hidden w-[27%] px-3 py-2.5 sm:table-cell">Name</th>
                <th className="hidden w-[9%] px-3 py-2.5 sm:table-cell">Loan Type</th>
                <th className="hidden w-[22%] px-3 py-2.5 sm:table-cell">Loan Account Number</th>
                <th className="hidden w-[12%] px-3 py-2.5 sm:table-cell">Date</th>
                <th className="hidden w-[15%] px-3 py-2.5 text-right sm:table-cell">Total</th>
              </>
            )}
            {isContribution && <th className="w-[30%] px-3 py-2.5 text-right sm:hidden">Amount</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {report.entries.map((entry, index) => {
            const ss = Number(entry.employerSs) + Number(entry.employerMpf) + Number(entry.employeeSs) + Number(entry.employeeMpf);
            return (
              <tr key={savedEntryKey(entry, index)}>
                {isContribution ? (
                  <>
                    <td className="hidden px-3 py-2.5 text-center text-slate-600 sm:table-cell">{index + 1}</td>
                    <td className="px-3 py-2.5 font-medium text-slate-800">{entry.employeeName}</td>
                    <td className="hidden px-3 py-2.5 font-mono text-slate-800 sm:table-cell">{entry.employeeSssNumber || "—"}</td>
                    <td className="hidden px-3 py-2.5 text-right font-medium text-slate-900 sm:table-cell">{formatMoney(ss)}</td>
                    <td className="hidden px-3 py-2.5 text-right font-medium text-slate-900 sm:table-cell">{formatMoney(entry.ec)}</td>
                    <td className="hidden px-3 py-2.5 text-right font-bold text-slate-950 sm:table-cell">{formatMoney(ss + Number(entry.ec))}</td>
                  </>
                ) : (
                  <>
                    <td className="hidden px-3 py-2.5 font-mono text-slate-800 sm:table-cell">{entry.employeeSssNumber || "—"}</td>
                    <td className="hidden break-words px-3 py-2.5 font-medium leading-snug text-slate-800 sm:table-cell">{entry.employeeName}</td>
                    <td className="hidden px-3 py-2.5 text-slate-800 sm:table-cell">{entry.loanType || "—"}</td>
                    <td className="hidden break-words px-3 py-2.5 font-mono text-slate-800 sm:table-cell">{entry.loanAccountNumber || "—"}</td>
                    <td className="hidden px-3 py-2.5 text-slate-800 sm:table-cell">{formatLoanDateMdy(entry.loanDate ?? null)}</td>
                    <td className="hidden px-3 py-2.5 text-right font-semibold text-slate-900 sm:table-cell">{formatMoney(entry.totalAmount)}</td>
                  </>
                )}
                {isContribution && <td className="px-3 py-2.5 text-right font-semibold text-slate-900 sm:hidden">{formatMoney(ss + Number(entry.ec))}</td>}
              </tr>
            );
          })}
        </tbody>
        {isContribution ? (
          <tfoot className="border-t border-slate-300 bg-slate-50">
            <tr>
              <th scope="row" colSpan={3} className="px-3 py-2.5 text-left font-bold text-slate-900">
                <div className="flex items-center justify-between gap-3">
                  <span>Totals</span>
                  <span className="text-xs font-semibold text-slate-700">Total Employees: {report.entries.length}</span>
                </div>
              </th>
              <td className="px-3 py-2.5 text-right font-bold text-slate-950">{formatMoney(contributionTotals.ssCents / 100)}</td>
              <td className="px-3 py-2.5 text-right font-bold text-slate-950">{formatMoney(contributionTotals.ecCents / 100)}</td>
              <td className="px-3 py-2.5 text-right font-bold text-slate-950">{formatMoney(report.amountDue)}</td>
            </tr>
          </tfoot>
        ) : <tfoot className="border-t border-slate-300 bg-slate-50">
          <tr>
            <th scope="row" colSpan={5} className="px-3 py-2.5 text-left font-bold text-slate-900">
              <div className="flex items-center justify-between gap-3">
                <span>Totals</span>
                <span className="text-xs font-semibold text-slate-700">Loan Entries: {report.entries.length}</span>
              </div>
            </th>
            <td className="px-3 py-2.5 text-right font-bold text-slate-950">{formatMoney(report.amountDue)}</td>
          </tr>
        </tfoot>}
      </table>
      {isContribution && (
        <>
          <ul aria-label="Employee contributions mobile list" className="sss-contribution-mobile-list divide-y divide-slate-100 sm:hidden">
            {report.entries.map((entry, index) => {
              return (
                <li key={savedEntryKey(entry, index)} className="flex items-center justify-between gap-4 px-4 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{entry.employeeName}</p>
                    <p className="mt-1 break-words text-[11px] font-medium text-slate-700">{entry.employeeSssNumber || "—"}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[11px] font-medium text-slate-700">Contribution</p>
                    <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-900">{formatMoney(entry.totalAmount)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="sss-contribution-mobile-totals grid grid-cols-2 gap-x-4 gap-y-2 border-t border-slate-300 bg-slate-50 px-4 py-3 sm:hidden">
            <div className="col-span-2 flex items-center justify-between gap-3">
              <p className="text-xs font-bold text-slate-900">Totals</p>
              <p className="text-xs font-semibold text-slate-700">Total Employees: {report.entries.length}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-700">SS</p>
              <p className="mt-0.5 text-xs font-bold tabular-nums text-slate-950">{formatMoney(contributionTotals.ssCents / 100)}</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold text-slate-700">EC</p>
              <p className="mt-0.5 text-xs font-bold tabular-nums text-slate-950">{formatMoney(contributionTotals.ecCents / 100)}</p>
            </div>
            <div className="col-span-2 flex items-center justify-between gap-3 border-t border-slate-300 pt-2">
              <p className="text-xs font-semibold text-slate-700">Total Contribution</p>
              <p className="text-xs font-bold tabular-nums text-slate-950">{formatMoney(report.amountDue)}</p>
            </div>
          </div>
        </>
      )}
      {!isContribution && (
        <>
          <SssLoanReportMobileList
            ariaLabel="SSS loan report entries"
            entries={report.entries.map((entry, index) => ({
              id: savedEntryKey(entry, index),
              employeeName: entry.employeeName,
              employeeSssNumber: entry.employeeSssNumber,
              details: [
                `Loan Type: ${entry.loanType || "—"}`,
                `Loan Account Number: ${entry.loanAccountNumber || "—"}`,
                `Date: ${formatLoanDateMdy(entry.loanDate ?? null)}`,
              ],
              amounts: [{ label: "Total", value: formatMoney(entry.totalAmount) }],
            }))}
          />
          <div className="sss-loan-report-mobile-totals grid gap-2 border-t border-slate-300 bg-slate-50 px-4 py-3 sm:hidden">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-bold text-slate-900">Loan Entries</p>
              <p className="text-xs font-semibold text-slate-700">{report.entries.length}</p>
            </div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-slate-700">Amount Due</p>
              <p className="text-xs font-bold tabular-nums text-slate-950">{formatMoney(report.amountDue)}</p>
            </div>
          </div>
        </>
      )}
    </div>
  </div>;
}

export function DeleteConfirmDialog({
  message, error, saving, onCancel, onConfirm, confirmLabel,
}: {
  message?: React.ReactNode;
  error?: string;
  saving: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  confirmLabel: string;
}) {
  return <div>
    <p className="text-sm leading-relaxed text-slate-700">{message}</p>
    {error && <div role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
    <div className="mt-6 flex justify-end gap-2"><button type="button" onClick={onCancel} disabled={saving} className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700">Cancel</button><button type="button" onClick={onConfirm} disabled={saving} className="h-10 rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Deleting..." : confirmLabel}</button></div>
  </div>;
}

export function ReportMetaLine({ report }: { report: Report }) {
  const name = report.creator?.name?.trim() || report.creator?.email || "Unknown";
  const formatted = report.createdAt
    ? new Intl.DateTimeFormat("en-PH", { month: "short", day: "2-digit", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(report.createdAt))
    : "—";
  return <p>Added by {name} · {formatted}</p>;
}
