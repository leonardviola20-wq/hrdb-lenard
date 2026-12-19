"use client";

import { useEffect, useRef, useState } from "react";
import type { SalesEntryBranch } from "@/lib/salesEntry";

export function SalesEntryBranchFilter({
  branches,
  selectedBranchKeys,
  onChange,
}: {
  branches: SalesEntryBranch[];
  selectedBranchKeys: string[];
  onChange: (branchKeys: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const popupId = "sales-entry-branch-filter";
  const selectedKeys = new Set(selectedBranchKeys);

  useEffect(() => {
    if (!open) return;

    function dismissOutside(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (popupRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      setOpen(false);
    }

    function dismissEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    }

    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("keydown", dismissEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("keydown", dismissEscape);
    };
  }, [open]);

  const selectionLabel = selectedBranchKeys.length === branches.length
    ? "All branches"
    : `${selectedBranchKeys.length} branch${selectedBranchKeys.length === 1 ? "" : "es"}`;

  return (
    <div className="relative min-w-0">
      <span className="mb-1 block text-sm font-medium text-slate-800">Compare branches</span>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={popupId}
        onClick={() => setOpen((current) => !current)}
        className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 text-left text-sm text-slate-900 hover:bg-slate-50"
      >
        <span className="truncate">{selectionLabel}</span>
        <span aria-hidden="true" className="text-xs">▾</span>
      </button>
      {open && (
        <div
          ref={popupRef}
          id={popupId}
          role="dialog"
          aria-label="Compare branches"
          className="absolute left-0 top-full z-30 mt-2 w-full min-w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-xl"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-slate-900">Select branches to compare</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close branch comparison"
              title="Close branch comparison"
              className="rounded px-2 py-1 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Close
            </button>
          </div>
          <div className="mb-2 flex gap-2">
            <button
              type="button"
              onClick={() => onChange(branches.map((branch) => branch.key))}
              className="text-xs font-semibold text-blue-800 hover:underline"
            >
              Select all
            </button>
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-xs font-semibold text-blue-800 hover:underline"
            >
              Clear
            </button>
          </div>
          <ul className="max-h-56 space-y-1 overflow-y-auto">
            {branches.map((branch) => (
              <li key={branch.key}>
                <label className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm text-slate-800 hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={selectedKeys.has(branch.key)}
                    onChange={(event) => {
                      const next = new Set(selectedKeys);
                      if (event.target.checked) next.add(branch.key);
                      else next.delete(branch.key);
                      onChange([...next]);
                    }}
                    className="h-4 w-4 accent-blue-800"
                  />
                  <span>{branch.name}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
