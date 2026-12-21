"use client";

import { useRef, type KeyboardEvent } from "react";
import type { LoanRow } from "@/app/actions/loans";

export const LOAN_PROVIDERS: LoanRow["provider"][] = ["SSS", "PAGIBIG"];

const LOAN_TABS: { id: LoanRow["provider"]; label: string }[] = [
  { id: "SSS", label: "SSS" },
  { id: "PAGIBIG", label: "Pag-IBIG" },
];

export default function LoanProviderTabs({
  activeProvider,
  onChange,
}: {
  activeProvider: LoanRow["provider"];
  onChange: (provider: LoanRow["provider"]) => void;
}) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % LOAN_TABS.length;
    else if (event.key === "ArrowLeft") nextIndex = (index + LOAN_TABS.length - 1) % LOAN_TABS.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = LOAN_TABS.length - 1;
    if (nextIndex === null) return;

    event.preventDefault();
    onChange(LOAN_TABS[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <div role="tablist" aria-label="Loans view" className="mb-3 flex shrink-0 border-b border-slate-200">
      {LOAN_TABS.map((tab, index) => {
        const selected = activeProvider === tab.id;
        const tabId = tab.id.toLowerCase();
        return (
          <button
            key={tab.id}
            ref={(element) => { tabRefs.current[index] = element; }}
            id={`loans-${tabId}-tab`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`loans-${tabId}-panel`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`min-h-11 border-b-2 px-5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              selected
                ? tab.id === "SSS"
                  ? "border-blue-600 text-blue-700"
                  : "border-emerald-600 text-emerald-700"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
