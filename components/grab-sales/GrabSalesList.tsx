"use client";

import { EllipsisVerticalIcon, EyeIcon, PencilSquareIcon, PrinterIcon, TrashIcon } from "@heroicons/react/24/outline";
import { useEffect, useRef, useState } from "react";
import {
  formatGrabSaleMoney,
  grabSaleBranchCode,
  sumGrabSaleEntries,
  type GrabSaleEntry,
} from "@/lib/grab-sales";

export type GrabSalesPrintScopeChoice = "monthly" | "yearly";

export type GrabSalesPrintSelection = {
  scope: GrabSalesPrintScopeChoice;
  period: { start: string; end: string };
};

type GrabSalesListProps = {
  entries: GrabSaleEntry[];
  totals: ReturnType<typeof sumGrabSaleEntries>;
  total: number;
  loading: boolean;
  error: string | null;
  employerName?: string;
  selectedBranch?: string | null;
  selectedMonth: number | null;
  selectedYear: number;
  onEdit: (entry: GrabSaleEntry) => void;
  onDelete: (entry: GrabSaleEntry) => void;
  onPrint: (selection: GrabSalesPrintSelection) => void;
};

function formatDate(value: string | Date): string {
  const date = typeof value === "string" ? value.slice(0, 10) : value.toISOString().slice(0, 10);
  const [year, month, day] = date.split("-");
  return `${month}/${day}/${year}`;
}

function money(value: number): string {
  return formatGrabSaleMoney(value);
}

const MONTH_ABBREVIATIONS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

function monthLastDay(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(new Date(year, month, 0).getDate()).padStart(2, "0")}`;
}

function defaultPeriod(scope: GrabSalesPrintScopeChoice, month: number | null, year: number) {
  if (scope === "yearly" || month === null) {
    return { start: `${year}-01-01`, end: `${year}-12-31` };
  }
  return { start: `${year}-${String(month).padStart(2, "0")}-01`, end: monthLastDay(year, month) };
}

/** Collapses a date-only value to its `YYYY-MM` month-picker value. */
function toMonthValue(date: string): string {
  return date.slice(0, 7);
}

export function GrabSalesList({
  entries,
  totals,
  total,
  loading,
  error,
  employerName,
  selectedBranch,
  selectedMonth,
  selectedYear,
  onEdit,
  onDelete,
  onPrint,
}: GrabSalesListProps) {
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [printMenuOpen, setPrintMenuOpen] = useState(false);
  const [viewingEntry, setViewingEntry] = useState<GrabSaleEntry | null>(null);
  const [printScope, setPrintScope] = useState<GrabSalesPrintScopeChoice>("monthly");
  // The period covered tracks the current monthly/annual filter: whenever the
  // filter (or report type) changes, the period is re-derived during render.
  // Any manual Start/End edit is discarded when the filter changes, which is
  // the intended behavior — the period always follows the selected filter.
  const [printedKey, setPrintedKey] = useState<string | null>(null);
  const [printPeriod, setPrintPeriod] = useState(() => defaultPeriod("monthly", selectedMonth, selectedYear));
  // The branch is part of the key so switching branch also re-derives the period
  // (and the print request), keeping the report scoped to the selected branch.
  const filterKey = `${printScope}|${selectedMonth ?? "all"}|${selectedYear}|${selectedBranch ?? "all"}`;
  if (printedKey !== filterKey) {
    setPrintedKey(filterKey);
    setPrintPeriod(defaultPeriod(printScope, selectedMonth, selectedYear));
  }
  const menuRef = useRef<HTMLDivElement>(null);
  const printMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const isNode = (value: EventTarget | null): value is Node => value instanceof Node;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!isNode(event.target)) return;
      if (openMenuId !== null && !menuRef.current?.contains(event.target)) setOpenMenuId(null);
      if (printMenuOpen && !printMenuRef.current?.contains(event.target)) setPrintMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenMenuId(null);
        setPrintMenuOpen(false);
        setViewingEntry(null);
      }
    };
    if (openMenuId !== null || printMenuOpen || viewingEntry !== null) {
      document.addEventListener("pointerdown", closeOnOutsidePointer);
      document.addEventListener("keydown", closeOnEscape);
    }
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [openMenuId, printMenuOpen, viewingEntry]);

  const sortedEntries = [...entries].sort((a, b) => {
    const dateOrder = String(a.date).slice(0, 10).localeCompare(String(b.date).slice(0, 10));
    return dateOrder || (a.id ?? 0) - (b.id ?? 0);
  });

  const showBranchColumn = !selectedBranch;

  return (
    <section className="flex max-h-[min(calc(100dvh-19rem),calc(10*2.9rem+6rem))] min-h-[320px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="flex shrink-0 flex-wrap items-start justify-between gap-2 border-b border-slate-200 px-4 pb-3 pt-3 sm:px-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Daily sales entries</h2>
          {selectedBranch && <p className="mt-0.5 text-sm font-medium text-slate-700">{selectedBranch}</p>}
          {employerName && <p className="mt-0.5 text-sm font-medium text-slate-700">{employerName}</p>}
        </div>
        <div className="flex items-center gap-3">
          <div ref={printMenuRef}>
            <button
              type="button"
              aria-label="Print options"
              aria-haspopup="menu"
              aria-expanded={printMenuOpen}
              onClick={() => setPrintMenuOpen((open) => !open)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <PrinterIcon className="h-5 w-5" aria-hidden="true" />
            </button>
            {printMenuOpen && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
                onClick={() => setPrintMenuOpen(false)}
              >
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Print report"
                onClick={(event) => event.stopPropagation()}
                className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-4 text-left shadow-xl"
              >
                <div className="mb-2 flex items-start justify-between gap-3">
                  <h3 className="text-base font-semibold text-slate-900">Print report</h3>
                  <button
                    type="button"
                    aria-label="Close print options"
                    onClick={() => setPrintMenuOpen(false)}
                    className="rounded-lg px-2 py-1 text-sm font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    Close
                  </button>
                </div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Report type</p>
                <div className="mt-1 grid grid-cols-2 gap-1" role="group" aria-label="Report type">
                  <button
                    type="button"
                    aria-pressed={printScope === "monthly"}
                    onClick={() => setPrintScope("monthly")}
                    className={`rounded-md border px-3 py-2 text-sm font-medium ${printScope === "monthly" ? "border-blue-600 bg-blue-50 text-blue-800" : "border-slate-200 text-slate-700 hover:bg-slate-50"}`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    aria-pressed={printScope === "yearly"}
                    onClick={() => setPrintScope("yearly")}
                    className={`rounded-md border px-3 py-2 text-sm font-medium ${printScope === "yearly" ? "border-blue-600 bg-blue-50 text-blue-800" : "border-slate-200 text-slate-700 hover:bg-slate-50"}`}
                  >
                    Annual
                  </button>
                </div>
                <p className="mt-2 text-xs text-slate-600">
                  Branch: <span className="font-semibold text-slate-800">{selectedBranch || "All branches"}</span>
                </p>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Period covered</p>
                {printScope === "yearly" ? (
                  <div className="mt-1 grid grid-cols-2 gap-2">
                    <label className="block text-xs text-slate-600">
                      Start
                      <select
                        value={String(Number(toMonthValue(printPeriod.start).slice(5, 7)))}
                        onChange={(event) => {
                          const month = Number(event.target.value);
                          setPrintPeriod({ start: `${selectedYear}-${String(month).padStart(2, "0")}-01`, end: printPeriod.end });
                        }}
                        className="mt-0.5 w-full rounded border border-gray-400 px-2 py-1.5 text-sm text-gray-900"
                      >
                        {MONTH_ABBREVIATIONS.map((label, index) => (
                          <option key={index + 1} value={index + 1}>{label}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-xs text-slate-600">
                      End
                      <select
                        value={String(Number(toMonthValue(printPeriod.end).slice(5, 7)))}
                        onChange={(event) => {
                          const month = Number(event.target.value);
                          setPrintPeriod({ start: printPeriod.start, end: monthLastDay(selectedYear, month) });
                        }}
                        className="mt-0.5 w-full rounded border border-gray-400 px-2 py-1.5 text-sm text-gray-900"
                      >
                        {MONTH_ABBREVIATIONS.map((label, index) => (
                          <option key={index + 1} value={index + 1}>{label}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                ) : (
                  <div className="mt-1 grid grid-cols-2 gap-2">
                    <label className="block text-xs text-slate-600">
                      Start
                      <input
                        type="date"
                        value={printPeriod.start}
                        onChange={(event) => setPrintPeriod({ start: event.target.value, end: printPeriod.end })}
                        className="mt-0.5 w-full rounded border border-gray-400 px-2 py-1.5 text-sm text-gray-900"
                      />
                    </label>
                    <label className="block text-xs text-slate-600">
                      End
                      <input
                        type="date"
                        value={printPeriod.end}
                        onChange={(event) => setPrintPeriod({ start: printPeriod.start, end: event.target.value })}
                        className="mt-0.5 w-full rounded border border-gray-400 px-2 py-1.5 text-sm text-gray-900"
                      />
                    </label>
                  </div>
                )}
                <button
                  type="button"
                  disabled={!printPeriod.start || !printPeriod.end || printPeriod.start > printPeriod.end}
                  onClick={() => {
                    setPrintMenuOpen(false);
                    onPrint({ scope: printScope, period: printPeriod });
                  }}
                  className="mt-3 w-full rounded-lg bg-[#172554] px-3 py-2 text-sm font-semibold text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Print
                </button>
              </div>
              </div>
            )}
          </div>
          <p className="text-sm text-slate-600">
            {total} entr{total === 1 ? "y" : "ies"}
          </p>
        </div>
      </header>

      {error ? (
        <p role="alert" className="m-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 sm:m-5">
          {error}
        </p>
      ) : loading ? (
        <p role="status" className="px-4 py-8 text-center text-sm text-slate-600 sm:px-5">
          Loading daily sales entries...
        </p>
      ) : (
      <>
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full min-w-[980px] border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-slate-50">
            <tr className="border-b border-slate-200">
              <th scope="col" className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Date</th>
              {showBranchColumn && (
                <th scope="col" className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Branch</th>
              )}
              <th scope="col" className="whitespace-nowrap px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-600"># Orders</th>
              <th scope="col" className="whitespace-nowrap px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-600">Order Value</th>
              <th scope="col" className="whitespace-nowrap px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-600">Commission 15%</th>
              <th scope="col" className="whitespace-nowrap px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-600">Merchant Promo</th>
              <th scope="col" className="whitespace-nowrap px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-600">Adjustments</th>
              <th scope="col" className="whitespace-nowrap px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-600">Total Earnings</th>
              <th scope="col" className="whitespace-nowrap px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-600">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {entries.length === 0 ? (
              <tr>
                <td colSpan={showBranchColumn ? 9 : 8} className="px-4 py-10 text-center text-sm text-slate-500">
                  No sales entries found for the selected month and branch.
                </td>
              </tr>
            ) : (
              sortedEntries.map((entry, index) => (
                <tr key={entry.id ?? `${entry.date}-${index}`} className={index % 2 === 1 ? "bg-slate-50 transition-colors hover:bg-slate-100" : "transition-colors hover:bg-slate-50"}>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">{formatDate(entry.date)}</td>
                  {showBranchColumn && (
                    <td className="whitespace-nowrap px-4 py-3 text-left font-medium text-slate-700">{grabSaleBranchCode(entry.branch) ?? "—"}</td>
                  )}
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{entry.numberOfOrders}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{money(entry.orderValue)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{money(entry.commission)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{money(entry.merchantPromo)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{money(entry.adjustments)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-slate-900">{money(entry.totalEarnings)}</td>
                  <td className="whitespace-nowrap px-4 py-2 text-center">
                    <div className="relative inline-flex" ref={openMenuId === (entry.id ?? index) ? menuRef : null}>
                      <button
                        type="button"
                        aria-label={`More actions for sales entry ${formatDate(entry.date)}`}
                        aria-haspopup="menu"
                        aria-expanded={openMenuId === (entry.id ?? index)}
                        onClick={() => setOpenMenuId((current) => current === (entry.id ?? index) ? null : (entry.id ?? index))}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                      >
                        <EllipsisVerticalIcon className="h-5 w-5" aria-hidden="true" />
                      </button>
                      {openMenuId === (entry.id ?? index) && (
                        <div role="menu" aria-label={`Sales entry actions ${formatDate(entry.date)}`} className="absolute right-0 top-full z-30 mt-1 w-36 rounded-lg border-slate-200 bg-white p-1 text-left shadow-xl">
                          <button type="button" role="menuitem" onClick={() => { setViewingEntry(entry); setOpenMenuId(null); }} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                            <EyeIcon className="h-4 w-4" aria-hidden="true" /> View
                          </button>
                          <button type="button" role="menuitem" onClick={() => { onEdit(entry); setOpenMenuId(null); }} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-blue-700 hover:bg-blue-50">
                            <PencilSquareIcon className="h-4 w-4" aria-hidden="true" /> Edit
                          </button>
                          <button type="button" role="menuitem" onClick={() => { onDelete(entry); setOpenMenuId(null); }} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-rose-700 hover:bg-rose-50">
                            <TrashIcon className="h-4 w-4" aria-hidden="true" /> Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot className="sticky bottom-0 z-10 bg-slate-50">
            <tr className="border-t border-slate-200">
              <th scope="row" className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-700">
                Total
              </th>
              {showBranchColumn && <th className="whitespace-nowrap px-4 py-3" aria-hidden="true" />}
              <th className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold tabular-nums text-slate-700">{totals.numberOfOrders}</th>
              <th className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold tabular-nums text-slate-700">{money(totals.orderValue)}</th>
              <th className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold tabular-nums text-slate-700">{money(totals.commission)}</th>
              <th className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold tabular-nums text-slate-700">{money(totals.merchantPromo)}</th>
              <th className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold tabular-nums text-slate-700">{money(totals.adjustments)}</th>
              <th className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold tabular-nums text-slate-900">{money(totals.totalEarnings)}</th>
              <th aria-hidden="true" />
            </tr>
          </tfoot>
        </table>
      </div>

      </>
      )}
      {viewingEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" onClick={() => setViewingEntry(null)}>
          <section role="dialog" aria-modal="true" aria-labelledby="grab-sale-view-title" onClick={(event) => event.stopPropagation()} className="w-full max-w-lg overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
            <header className="flex items-start justify-between gap-4 border-b border-slate-200 bg-slate-50 px-5 py-4">
              <div>
                <h2 id="grab-sale-view-title" className="text-lg font-semibold text-slate-900">Sales entry</h2>
                <p className="mt-0.5 text-sm text-slate-600">{formatDate(viewingEntry.date)}</p>
              </div>
              <div className="flex items-center gap-2">
                {grabSaleBranchCode(viewingEntry.branch) ? (
                  <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-blue-800" title={viewingEntry.branch ?? ""}>
                    {grabSaleBranchCode(viewingEntry.branch)} · {viewingEntry.branch}
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-600">No branch</span>
                )}
                <button type="button" aria-label="Close sales entry details" onClick={() => setViewingEntry(null)} className="rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-100">Close</button>
              </div>
            </header>
            <div className="space-y-4 px-5 py-4">
              <section>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Sales</h3>
                <dl className="grid grid-cols-2 gap-x-5 gap-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
                  <dt className="text-slate-500"># Orders</dt><dd className="text-right font-medium tabular-nums text-slate-900">{viewingEntry.numberOfOrders}</dd>
                  <dt className="text-slate-500">Order Value</dt><dd className="text-right font-medium tabular-nums text-slate-900">{money(viewingEntry.orderValue)}</dd>
                  <dt className="text-slate-500">Commission 15%</dt><dd className="text-right font-medium tabular-nums text-slate-900">{money(viewingEntry.commission)}</dd>
                  <dt className="text-slate-500">Merchant Promo</dt><dd className="text-right font-medium tabular-nums text-slate-900">{money(viewingEntry.merchantPromo)}</dd>
                </dl>
              </section>
              <section>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Result</h3>
                <dl className="grid grid-cols-2 gap-x-5 gap-y-2 rounded-lg border border-slate-200 bg-white p-4 text-sm">
                  <dt className="text-slate-500">Earnings</dt><dd className="text-right font-medium tabular-nums text-slate-900">{money(viewingEntry.earnings)}</dd>
                  <dt className="text-slate-500">Adjustments</dt><dd className="text-right font-medium tabular-nums text-slate-900">{money(viewingEntry.adjustments)}</dd>
                </dl>
                <div className="mt-2 flex items-center justify-between rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-sm">
                  <dt className="font-semibold text-slate-700">Total Earnings</dt>
                  <dd className="text-base font-bold tabular-nums text-blue-900">{money(viewingEntry.totalEarnings)}</dd>
                </div>
              </section>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}



