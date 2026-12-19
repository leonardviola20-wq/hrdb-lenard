"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";

export function SalesEntryMobileFilters({ children }: { children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  const label = expanded ? "Hide entry filters" : "Show entry filters";

  return (
    <>
      <button
        type="button"
        aria-label={label}
        aria-expanded={expanded}
        aria-controls="sales-entry-entry-filters"
        title={label}
        onClick={() => setExpanded((current) => !current)}
        className="col-start-2 row-start-1 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-900 sm:col-auto sm:row-auto sm:hidden"
      >
        <MagnifyingGlassIcon aria-hidden="true" className="h-5 w-5" />
      </button>
      <div
        id="sales-entry-entry-filters"
        className={`${expanded ? "flex" : "hidden"} col-span-full row-start-2 w-full flex-wrap items-end gap-2 sm:col-auto sm:row-auto sm:w-auto sm:flex`}
      >
        {children}
      </div>
    </>
  );
}
