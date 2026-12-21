"use client";

import { useRef, type KeyboardEvent } from "react";

export type GrabSalesView = "entries" | "compare";

const VIEW_TABS: {
  id: GrabSalesView;
  label: string;
  tabId: string;
  panelId: string;
}[] = [
  {
    id: "entries",
    label: "Daily entries",
    tabId: "grab-sales-entries-tab",
    panelId: "grab-sales-entries-panel",
  },
  {
    id: "compare",
    label: "Compare branches",
    tabId: "grab-sales-compare-tab",
    panelId: "grab-sales-compare-panel",
  },
];

export function GrabSalesViewTabs({
  selectedView,
  onChange,
}: {
  selectedView: GrabSalesView;
  onChange: (view: GrabSalesView) => void;
}) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % VIEW_TABS.length;
    else if (event.key === "ArrowLeft") nextIndex = (index + VIEW_TABS.length - 1) % VIEW_TABS.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = VIEW_TABS.length - 1;
    if (nextIndex === null) return;

    event.preventDefault();
    const nextTab = VIEW_TABS[nextIndex];
    if (!nextTab) return;
    onChange(nextTab.id);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <div role="tablist" aria-label="Grab Sales view" className="mt-0 mb-4 flex shrink-0 border-b border-slate-200">
      {VIEW_TABS.map((tab, index) => {
        const selected = selectedView === tab.id;
        return (
          <button
            key={tab.id}
            ref={(element) => { tabRefs.current[index] = element; }}
            id={tab.tabId}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={tab.panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`min-h-11 border-b-2 px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              selected
                ? "border-blue-700 text-blue-800"
                : "border-transparent text-slate-700 hover:text-slate-900"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
