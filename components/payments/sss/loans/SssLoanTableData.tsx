"use client";

import { PencilSquareIcon, TrashIcon } from "@heroicons/react/24/outline";
import type { ReactNode } from "react";
import type { LoanRow } from "@/app/actions/loans";
import ScrollableListTable from "@/components/ui/ScrollableListTable";
import { loanStatusLabels, loanStatusStyles, peso } from "@/components/payments/loans/shared/format";
import LoanActionsMenu from "@/components/payments/loans/LoanActionsMenu";
import { getLoanReportPerCutoffAmount } from "@/lib/loanReportMonthly";
import { getSssLoanStartDateFromApi } from "@/lib/sssLoanBalance";

type Props = {
  provider: LoanRow["provider"];
  loans: LoanRow[];
  filtered: LoanRow[];
  showEmployerColumn?: boolean;
  sortColumn?: "employee" | "loanType" | "date";
  sortDirection?: "asc" | "desc";
  onSortToggle?: (column: "employee" | "loanType" | "date") => void;
  monthlyAmortizationTotal?: string;
  employeeCount?: number;
  belowToolbarContent?: ReactNode;
  onEdit: (loan: LoanRow) => void;
  onDelete: (loan: LoanRow) => void;
  onView?: (loan: LoanRow) => void;
};

export default function LoanTableData({
  provider,
  loans,
  filtered,
  showEmployerColumn = false,
  sortColumn,
  sortDirection,
  onSortToggle,
  monthlyAmortizationTotal = "0.00",
  employeeCount = 0,
  belowToolbarContent,
  onEdit,
  onDelete,
  onView,
}: Props) {
  const dedicatedSssList = provider === "SSS" && showEmployerColumn;
  const gridColumns =
    provider === "SSS"
      ? dedicatedSssList
        ? "grid-cols-[minmax(0,1.1fr)_minmax(0,1.2fr)_minmax(5.5rem,0.8fr)] sm:grid-cols-[minmax(12rem,2fr)_minmax(10rem,1.5fr)_minmax(12rem,1.5fr)_minmax(8rem,1fr)_minmax(9rem,1fr)_minmax(7rem,0.8fr)_minmax(8rem,0.8fr)]"
        : "grid-cols-[minmax(0,1fr)_minmax(6rem,auto)] sm:grid-cols-[23fr_17fr_18fr_15fr_15fr_12fr]"
      : "grid-cols-[minmax(220px,2fr)_0.8fr_1.2fr_1.3fr_0.8fr_1fr_1fr_1fr_1.3fr_0.8fr]";
  const compactSssColumns = provider === "SSS" && !showEmployerColumn;
  const hideOptionalColumnsOnMobile = compactSssColumns;
  const cellPadding = dedicatedSssList ? "px-2 py-3 sm:px-4" : "px-4 py-3";
  const showListFooter = provider === "SSS" && showEmployerColumn;

  return (
    <div className={`min-w-0 ${provider === "SSS" ? "flex min-h-0 flex-1 flex-col" : "lg:flex lg:min-h-[calc(100dvh-344px)] lg:flex-col"}`}>
      {belowToolbarContent ?? (
        <div className={`min-w-0 ${provider === "SSS" ? "flex min-h-0 flex-1 flex-col" : "lg:flex lg:min-h-0 lg:flex-1 lg:flex-col"}`}>
          {loans.length === 0 && !showListFooter ? (
            <p role="status" className="rounded-lg border border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-700">
              No loans recorded yet.
            </p>
          ) : (
            <ScrollableListTable
              ariaLabel={`${provider} loans`}
              className={`rounded-xl border border-slate-200 bg-white shadow-sm ${dedicatedSssList ? "sss-employee-loan-list-table" : ""} ${provider === "SSS" ? "min-h-0 flex-1" : "lg:min-h-0 lg:flex-1"}`}
              contentClassName={`text-left text-sm ${provider === "SSS" ? "" : "min-w-[1200px]"}`}
              contentStyle={dedicatedSssList ? { minWidth: 1200 } : undefined}
              header={
                <div role="row" className={`grid border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-700 ${gridColumns}`}>
                  <div
                    role="columnheader"
                    aria-sort={sortColumn === "employee" && sortDirection
                      ? sortDirection === "asc" ? "ascending" : "descending"
                      : undefined}
                    className={cellPadding}
                  >
                    {showEmployerColumn && onSortToggle ? (
                      <button
                        type="button"
                        onClick={() => onSortToggle("employee")}
                        aria-label={sortColumn === "employee"
                          ? `Sort by employee name; currently ${sortDirection === "asc" ? "A to Z" : "Z to A"}`
                          : "Sort by employee name A to Z"}
                        className="inline-flex items-center gap-1 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        Employee <span aria-hidden="true">{sortColumn === "employee" ? sortDirection === "asc" ? "↑" : "↓" : "↕"}</span>
                      </button>
                    ) : "Employee"}
                  </div>
                  {showEmployerColumn && (
                    <div role="columnheader" className={`${cellPadding} ${dedicatedSssList ? "hidden sm:block" : ""}`}>
                      Employer
                    </div>
                  )}
                  {provider !== "SSS" && <div role="columnheader" className={cellPadding}>Provider</div>}
                  <div
                    role="columnheader"
                    aria-sort={sortColumn === "loanType" && sortDirection
                      ? sortDirection === "asc" ? "ascending" : "descending"
                      : undefined}
                    className={`${cellPadding} ${hideOptionalColumnsOnMobile ? "hidden sm:block" : ""}`}
                  >
                    {showEmployerColumn && onSortToggle ? (
                      <button
                        type="button"
                        onClick={() => onSortToggle("loanType")}
                        aria-label={sortColumn === "loanType"
                          ? `Sort by loan type; currently ${sortDirection === "asc" ? "A to Z" : "Z to A"}`
                          : "Sort by loan type A to Z"}
                        className="inline-flex items-center gap-1 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        Loan Type <span aria-hidden="true">{sortColumn === "loanType" ? sortDirection === "asc" ? "↑" : "↓" : "↕"}</span>
                      </button>
                    ) : "Loan Type"}
                  </div>
                  {!dedicatedSssList && <div role="columnheader" className={`${cellPadding} ${hideOptionalColumnsOnMobile ? "hidden sm:block" : ""}`}>Account No.</div>}
                  {dedicatedSssList && <div role="columnheader" className={`${cellPadding} hidden sm:block`}>Date Started</div>}
                  <div
                    role="columnheader"
                    aria-sort={sortColumn === "date" && sortDirection
                      ? sortDirection === "asc" ? "ascending" : "descending"
                      : undefined}
                    className={`${cellPadding} ${dedicatedSssList || hideOptionalColumnsOnMobile ? "hidden sm:block" : ""}`}
                  >
                    {showEmployerColumn && onSortToggle ? (
                      <button
                        type="button"
                        onClick={() => onSortToggle("date")}
                        aria-label={sortColumn === "date"
                          ? `Sort by ${dedicatedSssList ? "Start of Payment" : "loan date"}; currently ${sortDirection === "asc" ? "oldest first" : "newest first"}`
                          : `Sort by ${dedicatedSssList ? "Start of Payment" : "loan date"}; newest first`}
                        className="inline-flex whitespace-nowrap items-center gap-1 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {dedicatedSssList ? "Start of Payment" : "Date"} <span aria-hidden="true">{sortColumn === "date" ? sortDirection === "asc" ? "↑" : "↓" : "↕"}</span>
                      </button>
                    ) : dedicatedSssList ? "Start of Payment" : "Date"}
                  </div>
                  {provider !== "SSS" && <div role="columnheader" className={`${cellPadding} text-right`}>Amount</div>}
                  <div role="columnheader" className={`${cellPadding} text-right`}>Monthly</div>
                  {dedicatedSssList && <div role="columnheader" className={`${cellPadding} hidden text-right sm:block`}>Per Cut-Off</div>}
                  {provider !== "SSS" && <div role="columnheader" className={`${cellPadding} text-right`}>Outstanding</div>}
                  {provider !== "SSS" && <div role="columnheader" className={cellPadding}>Status</div>}
                  {!dedicatedSssList && <div role="columnheader" className={`${cellPadding} text-right ${compactSssColumns ? "hidden sm:block" : ""}`}>Action</div>}
                </div>
              }
              rowsClassName="divide-y divide-slate-100"
              footer={showListFooter ? (
                <div role="row" className={`grid border-t border-slate-200 bg-slate-50 text-sm font-semibold text-slate-900 ${gridColumns}`}>
                  <div role="cell" className={`col-span-2 sm:col-span-5 ${cellPadding}`}>
                    Employees: {employeeCount}
                    {" · Number of Loans: "}{filtered.length}
                  </div>
                  <div role="cell" className={`col-span-1 sm:col-span-2 ${cellPadding} text-right tabular-nums`}>
                    Total: {peso(monthlyAmortizationTotal)}
                  </div>
                </div>
              ) : undefined}
            >
              {filtered.length === 0 ? (
                <div role="row" className={`grid ${gridColumns}`}>
                  <div role="cell" className="[grid-column:1/-1] px-4 py-8 text-center text-sm text-slate-700">
                    No SSS loans match your selected filters.
                  </div>
                </div>
              ) : filtered.map((loan) => {
                const startOfPayment = dedicatedSssList
                  ? getSssLoanStartDateFromApi(loan.loanDate, loan.loanType)
                  : null;
                return (
                <div
                  key={loan.id}
                  role="row"
                  tabIndex={onView ? 0 : undefined}
                  aria-label={onView ? `View SSS loan details for ${loan.employeeName}, account ${loan.loanAccountNumber}` : undefined}
                  onClick={onView ? (event) => {
                    if (event.target instanceof Element && event.target.closest("[data-loan-row-actions]")) return;
                    onView(loan);
                  } : undefined}
                  onKeyDown={onView ? (event) => {
                    if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
                    event.preventDefault();
                    onView(loan);
                  } : undefined}
                  className={`grid text-slate-900 ${gridColumns} ${onView ? "cursor-pointer transition-colors hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500" : ""}`}
                >
                  <div role="cell" className={`${cellPadding} font-medium text-slate-900`}>
                    {provider === "SSS" ? (
                      <>
                        <span className="block truncate">{loan.employeeNameMiddleInitial}</span>
                        <span className="mt-0.5 block truncate font-mono text-xs font-normal text-slate-800">
                          {loan.employeeSssNumber || "—"}
                        </span>
                        {dedicatedSssList && (
                          <span className="mt-1 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
                            <span className="inline-flex max-w-full truncate rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-800">
                              {loan.source === "LEGACY_SSS_LOAN" ? "Legacy SSS Loan" : "Loan List"}
                            </span>
                            <span className={`text-xs font-semibold sm:hidden ${loan.status === "ACTIVE" ? "text-blue-700" : "text-slate-700"}`}>
                              {loanStatusLabels[loan.status]}
                            </span>
                          </span>
                        )}
                      </>
                    ) : loan.employeeName}
                  </div>
                  {showEmployerColumn && (
                    <div role="cell" className={`${cellPadding} ${dedicatedSssList ? "hidden sm:block" : ""}`}>
                      <span className="block truncate">{loan.employerName || "—"}</span>
                      {dedicatedSssList && (
                        <span className={`mt-0.5 hidden text-xs font-semibold sm:block ${loan.status === "ACTIVE" ? "text-blue-700" : "text-slate-700"}`}>
                          {loanStatusLabels[loan.status]}{loan.statusReason ? ` — ${loan.statusReason}` : ""}
                        </span>
                      )}
                    </div>
                  )}
                  {provider !== "SSS" && <div role="cell" className={cellPadding}>{loan.provider === "SSS" ? "SSS" : "Pag-IBIG"}</div>}
                  <div role="cell" className={`${cellPadding} ${hideOptionalColumnsOnMobile ? "hidden sm:block" : ""}`}>
                    {provider === "SSS" ? (
                      <>
                        <span className="block">{loan.loanType}</span>
                        {dedicatedSssList ? (
                          <span className="mt-1 block break-all font-mono text-xs font-normal text-slate-800 sm:break-normal sm:truncate sm:whitespace-nowrap">
                            {loan.loanAccountNumber}
                          </span>
                        ) : (
                          <span className={`mt-0.5 block text-xs font-semibold ${loan.status === "ACTIVE" ? "text-blue-700" : "text-slate-700"}`}>
                            {loanStatusLabels[loan.status]}{loan.statusReason ? ` — ${loan.statusReason}` : ""}
                          </span>
                        )}
                      </>
                    ) : loan.loanType}
                  </div>
                  {!dedicatedSssList && (
                    <div role="cell" className={`${cellPadding} font-mono text-xs ${hideOptionalColumnsOnMobile ? "hidden sm:block" : ""}`}>
                      <span className="block truncate">{loan.loanAccountNumber}</span>
                    </div>
                  )}
                  {dedicatedSssList && (
                    <div role="cell" className={`${cellPadding} hidden whitespace-nowrap sm:block`}>
                      {loan.loanDate ?? "—"}
                    </div>
                  )}
                  <div role="cell" className={`${cellPadding} whitespace-nowrap ${dedicatedSssList || hideOptionalColumnsOnMobile ? "hidden sm:block" : ""}`}>
                    {dedicatedSssList
                      ? startOfPayment?.toISOString().slice(0, 10) ?? "—"
                      : loan.loanDate ?? "—"}
                  </div>
                  {provider !== "SSS" && <div role="cell" className={`${cellPadding} text-right tabular-nums text-slate-900`}>{loan.totalAmount === "" ? "—" : peso(loan.totalAmount)}</div>}
                  <div role="cell" className={`${cellPadding} whitespace-nowrap text-right tabular-nums text-slate-900`}>{peso(loan.monthlyAmortization)}</div>
                  {dedicatedSssList && (
                    <div role="cell" className={`${cellPadding} hidden whitespace-nowrap text-right tabular-nums text-slate-900 sm:block`}>
                      {peso(getLoanReportPerCutoffAmount(loan.monthlyAmortization))}
                    </div>
                  )}
                  {provider !== "SSS" && <div role="cell" className={`${cellPadding} text-right font-semibold tabular-nums text-slate-900`}>{loan.outstandingBalance === "" ? "—" : peso(loan.outstandingBalance)}</div>}
                  {provider !== "SSS" && <div role="cell" className={cellPadding}>
                    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${loanStatusStyles[loan.status]}`}>
                      {loanStatusLabels[loan.status]}{loan.statusReason ? ` — ${loan.statusReason}` : ""}
                    </span>
                  </div>}
                  {!dedicatedSssList && (
                    <div role="cell" data-loan-row-actions={onView ? "" : undefined} className={`${cellPadding} text-right ${compactSssColumns ? "hidden sm:block" : ""}`}>
                      {provider === "SSS" ? (
                        <LoanActionsMenu loan={loan} onEdit={onEdit} onDelete={onDelete} />
                      ) : (
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(loan)}
                            aria-label={`Edit loan for ${loan.employeeName}`}
                            title="Edit loan"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-blue-700 transition hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <PencilSquareIcon aria-hidden="true" className="h-5 w-5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(loan)}
                            aria-label={`Delete loan for ${loan.employeeName}`}
                            title="Delete loan"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-rose-600 transition hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-500"
                          >
                            <TrashIcon aria-hidden="true" className="h-5 w-5" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                );
              })}
            </ScrollableListTable>
          )}
        </div>
      )}
    </div>
  );
}
