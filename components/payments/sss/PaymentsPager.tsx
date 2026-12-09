"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";

/** 8-per-page pager shown in the Payments list card footer. */
export function PaymentsPager({
  page,
  pageCount,
  total,
  onPrev,
  onNext,
  noun,
  pageSize = 8,
}: {
  page: number;
  pageCount: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
  noun: string;
  pageSize?: number;
}) {
  return (
    <div className="benefit-report-footer">
      <span>
        {total === 0
          ? `No ${noun}`
          : `Showing ${Math.min(total, (page - 1) * pageSize + 1)}–${Math.min(total, page * pageSize)} of ${total} ${noun}`}
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onPrev}
          disabled={page <= 1}
          aria-label="Previous page"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ChevronLeftIcon aria-hidden="true" className="h-4 w-4" />
        </button>
        <span className="text-xs font-semibold text-slate-700">Page {page} of {pageCount}</span>
        <button
          type="button"
          onClick={onNext}
          disabled={page >= pageCount}
          aria-label="Next page"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ChevronRightIcon aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
