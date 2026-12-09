"use client";

import { useEffect, useRef } from "react";
import { ChevronDownIcon, TrashIcon } from "@heroicons/react/24/outline";
import { monthNames } from "../shared/format";
import type { Employer, PaymentKind, SssReportDraft } from "../shared/types";

/**
 * Saved-drafts popover button with a live count. Resuming/deleting is delegated,
 * so the same control works in the reports panel heading and the payments list.
 * `renderMeta` lets a caller show its own second line (the reports panel shows the
 * employer name; the payments list is already scoped to one employer).
 */
export function DraftsMenu({
  visibleReportDrafts,
  draftMenuOpen,
  setDraftMenuOpen,
  kind,
  employers,
  saving = false,
  resumeReportDraft,
  deleteReportDraft,
  title = "Saved Drafts",
  renderMeta,
}: {
  visibleReportDrafts: SssReportDraft[];
  draftMenuOpen: boolean;
  setDraftMenuOpen: (open: boolean) => void;
  kind: PaymentKind;
  employers: Employer[];
  saving?: boolean;
  resumeReportDraft: (draft: SssReportDraft) => void;
  deleteReportDraft: (draft: SssReportDraft) => void;
  title?: string;
  renderMeta?: (draft: SssReportDraft) => string;
}) {
  const draftMenuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!draftMenuOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (event.target instanceof Node && !draftMenuRef.current?.contains(event.target)) setDraftMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDraftMenuOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [draftMenuOpen, setDraftMenuOpen]);

  const hasDrafts = visibleReportDrafts.length > 0;
  return (
    <div ref={draftMenuRef} className="relative">
      <button type="button" aria-expanded={draftMenuOpen} aria-controls="sss-drafts-menu" onClick={() => setDraftMenuOpen(!draftMenuOpen)} className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-sm font-semibold shadow-sm transition focus:outline-none focus:ring-2 focus:ring-amber-500 ${hasDrafts ? "border-amber-400 bg-amber-100 text-amber-950 hover:bg-amber-200" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`}>
        Drafts
        <span className={`inline-flex min-w-6 items-center justify-center rounded-full px-1.5 py-0.5 text-xs ${hasDrafts ? "bg-amber-600 text-white" : "bg-slate-100 text-slate-700"}`}>{visibleReportDrafts.length}</span>
        <ChevronDownIcon className={`h-4 w-4 transition-transform ${draftMenuOpen ? "rotate-180" : ""}`} />
      </button>
      {draftMenuOpen && <div id="sss-drafts-menu" className="absolute left-0 z-30 mt-2 max-h-[min(70vh,32rem)] w-[min(24rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-amber-200 bg-white shadow-xl">
        <div className="sticky top-0 border-b border-amber-100 bg-amber-50 px-4 py-3">
          <h2 className="font-bold text-slate-900">{title}</h2>
          <p className="mt-0.5 text-xs text-slate-600">Select a {kind === "CONTRIBUTION" ? "contribution" : "loan"} draft to continue.</p>
        </div>
        {hasDrafts ? <ul className="divide-y divide-slate-100">{visibleReportDrafts.map((savedDraft) => <li key={savedDraft.id} className="flex items-start gap-3 px-4 py-3">
          <button type="button" disabled={saving} onClick={() => void resumeReportDraft(savedDraft)} className="min-w-0 flex-1 rounded-md text-left focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50">
            <span className="block truncate text-sm font-semibold text-slate-800">{renderMeta
              ? renderMeta(savedDraft)
              : employers.find((employer) => employer.id === savedDraft.employerId)?.name || "Employer not selected"}</span>
            <span className="mt-1 block text-xs text-slate-600">{savedDraft.prn ? `PRN ${savedDraft.prn} {"\u00B7"} ` : ""}{monthNames[savedDraft.applicableMonth - 1]} {savedDraft.applicableYear} {"\u00B7"} {savedDraft.entries.length} {savedDraft.kind === "LOAN" ? `loan account${savedDraft.entries.length === 1 ? "" : "s"}` : `employee${savedDraft.entries.length === 1 ? "" : "s"}`}</span>
            <span className="mt-1 block text-[11px] text-slate-500">Updated {new Date(savedDraft.updatedAt).toLocaleString()}</span>
          </button>
          <button type="button" disabled={saving} onClick={() => void deleteReportDraft(savedDraft)} className="shrink-0 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"><TrashIcon className="h-3.5 w-3.5" aria-hidden="true" /><span className="sr-only">Delete draft</span></button>
        </li>)}</ul> : <p className="px-4 py-6 text-center text-sm text-slate-500">No saved drafts for this report type.</p>}
      </div>}
    </div>
  );
}
