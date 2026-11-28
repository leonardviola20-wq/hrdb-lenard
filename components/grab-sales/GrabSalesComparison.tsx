"use client";

import { formatGrabSaleMoney, grabSaleComparisonLabel } from "@/lib/grab-sales";
import type {
  GrabSalesComparisonPrintRequest,
} from "@/components/grab-sales/GrabSalesPrintReport";
import { GrabSalesComparisonFilters } from "@/components/grab-sales/_components/GrabSalesComparisonFilters";
import { GrabSalesComparisonTable } from "@/components/grab-sales/_components/GrabSalesComparisonTable";
import {
  useGrabSalesComparison,
  type GrabSalesComparisonView,
} from "@/components/grab-sales/_hooks/useGrabSalesComparison";

type GrabSalesComparisonProps = {
  /** Comparison filters, lifted to the page so they survive leaving the view. */
  value: GrabSalesComparisonView;
  onChange: (next: GrabSalesComparisonView) => void;
  /** Toolbar year: seeds the period presets. */
  year: number;
  fetchEntriesUrl?: (params: URLSearchParams) => string;
  onPrint: (request: GrabSalesComparisonPrintRequest) => void;
};

/**
 * Branch-vs-branch comparison card. Composition only: data comes from
 * useGrabSalesComparison, filters and table are their own components.
 */
export function GrabSalesComparison({
  value,
  onChange,
  year,
  fetchEntriesUrl,
  onPrint,
}: GrabSalesComparisonProps) {
  const { comparison, entries, loading, error, refresh } = useGrabSalesComparison(value, { fetchEntriesUrl });
  const { branchA, branchB, period } = value;

  const labelA = grabSaleComparisonLabel(branchA);
  const labelB = grabSaleComparisonLabel(branchB);
  const invalidPeriod = !period.start || !period.end || period.start > period.end;
  const sameBranch = branchA !== "" && branchA === branchB;
  const totalDiff = comparison.metrics.find((metric) => metric.key === "totalEarnings")?.diff ?? 0;
  const busy = loading || invalidPeriod;

  return (
    <section className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 px-4 pb-3 pt-3 sm:px-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Branch comparison</h2>
          <p className="mt-0.5 text-sm text-slate-700">
            {labelA} vs {labelB} · {period.start} – {period.end}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={refresh}
            disabled={busy}
            className="inline-flex h-8 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={() => onPrint({ scope: "yearly", period, branchA, branchB, entries })}
            disabled={busy}
            className="inline-flex h-8 items-center justify-center rounded-lg bg-[#172554] px-3 text-sm font-semibold text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Print comparison
          </button>
        </div>
      </header>

      <GrabSalesComparisonFilters
        branchA={branchA}
        branchB={branchB}
        period={period}
        year={year}
        onChange={onChange}
      />

      {invalidPeriod && (
        <p role="alert" className="mx-4 mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 sm:mx-5">
          The comparison start date must be on or before the end date.
        </p>
      )}
      {sameBranch && !invalidPeriod && (
        <p role="status" className="mx-4 mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 sm:mx-5">
          Both sides show {labelA}. Pick a different second branch to compare.
        </p>
      )}

      {error ? (
        <p role="alert" className="m-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 sm:m-5">
          {error}
        </p>
      ) : loading ? (
        <p role="status" className="px-4 py-8 text-center text-sm text-slate-700 sm:px-5">
          Loading comparison...
        </p>
      ) : invalidPeriod ? (
        <p className="px-4 py-8 text-center text-sm text-slate-700 sm:px-5">No comparison available.</p>
      ) : (
        <GrabSalesComparisonTable comparison={comparison} labelA={labelA} labelB={labelB} />
      )}

      <footer className="border-t border-slate-200 px-4 py-3 text-sm text-slate-700 sm:px-5">
        {error || invalidPeriod
          ? "No comparison available."
          : sameBranch
            ? "Pick two different branches to see a comparison."
            : totalDiff === 0
              ? "Both branches earn the same total for the selected period."
              : `${totalDiff > 0 ? labelA : labelB} earns ${formatGrabSaleMoney(Math.abs(totalDiff))} more in total earnings for the selected period.`}
      </footer>
    </section>
  );
}
