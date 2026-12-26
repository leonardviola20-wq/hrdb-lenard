"use client";

import { useState } from "react";
import {
  formatSalesEntryCompactAmount,
  formatSalesEntryFullAmount,
  type SalesEntryAnalyticsSummary,
} from "@/lib/salesEntryAnalytics";

type SummaryCardState = {
  label: string;
  value: number;
};

function cardStates(summary: SalesEntryAnalyticsSummary): SummaryCardState[][] {
  return [
    [
      { label: "Gross Sales", value: summary.grossSales },
      { label: "Gross Receipts", value: summary.grossReceipts },
    ],
    [
      { label: "Net Sales", value: summary.netSales },
      { label: "Total Collection", value: summary.totalCollection },
    ],
    [
      { label: "Cards Sales", value: summary.cards },
      { label: "Cash Sales", value: summary.cash },
      { label: "Grab Sales", value: summary.grabSales },
    ],
    [
      { label: "Service Charge", value: summary.serviceCharge },
      { label: "Discounts", value: summary.discounts },
    ],
    [
      { label: "VAT Sales", value: summary.vatSales },
      { label: "VAT Collected", value: summary.vatCollected },
      { label: "VAT Exempt", value: summary.vatExempt },
    ],
    [
      { label: "Avg. Sales / Pax", value: summary.averageSalesPerPax },
      { label: "Avg. Sales / Day", value: summary.averageSalesPerDay },
      { label: "Avg. Sales / Week", value: summary.averageSalesPerWeek },
      { label: "Avg. Sales / Month", value: summary.averageSalesPerMonth },
    ],
  ];
}

export function SalesEntryAnalyticsSummaryCards({
  summary,
  periodLabel,
}: {
  summary: SalesEntryAnalyticsSummary;
  periodLabel?: string;
}) {
  const [states, setStates] = useState<number[]>([0, 0, 0, 0, 0, 0]);
  const cards = cardStates(summary);

  return (
    <section aria-label="Sales analytics summary" className="grid shrink-0 grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
      {cards.map((options, cardIndex) => {
        const active = options[states[cardIndex] ?? 0] ?? options[0];
        const compact = formatSalesEntryCompactAmount(active.value);
        const full = formatSalesEntryFullAmount(active.value);
        const isCycleable = options.length > 1;
        return (
          <button
            key={cardIndex}
            type="button"
            aria-label={`${active.label}: ${full}${periodLabel ? ` for ${periodLabel}` : ""}${isCycleable ? `. Click to switch to ${options[(states[cardIndex] + 1) % options.length].label}` : ""}`}
            onClick={() => {
              if (!isCycleable) return;
              setStates((current) => current.map((state, index) =>
                index === cardIndex ? (state + 1) % options.length : state
              ));
            }}
            className={`group relative flex min-w-0 cursor-pointer flex-col items-start justify-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-6 text-left shadow-sm transition hover:border-blue-300 hover:bg-blue-50/40 focus-visible:outline-2 focus-visible:outline-blue-700 focus-visible:outline-offset-2 ${isCycleable ? "" : "cursor-default"}`}
          >
            <span className="w-full truncate text-2xl font-bold leading-tight tracking-tight text-slate-900">
              {compact}
            </span>
            <span className="w-full truncate text-xs font-semibold uppercase tracking-wide text-slate-600">{active.label}</span>
            <span
              role="tooltip"
              className="pointer-events-none absolute left-1/2 top-full z-30 mt-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-xs font-semibold text-white shadow-lg group-hover:block group-focus-visible:block"
            >
              {full}
            </span>
          </button>
        );
      })}
    </section>
  );
}
