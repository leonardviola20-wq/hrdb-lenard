"use client";

import { useEffect, useRef } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import type { SalesEntryInput } from "@/lib/salesEntry";
import type { SalesEntryBranch } from "@/lib/salesEntry";
import type { SalesEntryCardType, SalesEntryCreateCardTypeResult, SalesEntryRecord } from "../_hooks/useSalesEntryData";
import { SalesEntryForm } from "./SalesEntryForm";

type SaveResult = { ok: true } | { ok: false; error: string };

export function SalesEntryDialog({
  month,
  branch,
  cardTypes,
  initialEntry,
  existingEntryDates,
  onClose,
  onSave,
  onDelete,
  onCreateCardType,
}: {
  month: string;
  branch: SalesEntryBranch;
  cardTypes: SalesEntryCardType[];
  initialEntry: SalesEntryRecord | null;
  existingEntryDates?: readonly string[];
  onClose: () => void;
  onSave: (input: SalesEntryInput) => Promise<SaveResult>;
  onDelete: (id: number) => Promise<SaveResult>;
  onCreateCardType: (name: string) => Promise<SalesEntryCreateCardTypeResult>;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.focus();
    if (!initialEntry) {
      const grossSales = document.getElementById("sales-entry-gross-sales");
      if (grossSales instanceof HTMLInputElement) grossSales.focus();
    }
    return () => previousFocus?.focus();
  }, [initialEntry]);

  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) {
        const dialogs = document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"]');
        if (dialogs.item(dialogs.length - 1) !== dialogRef.current) return;
        event.preventDefault();
        onClose();
      }
    }

    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-2 sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sales-entry-dialog-heading"
        tabIndex={-1}
        className="flex max-h-[calc(100dvh-1rem)] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl sm:max-h-[calc(100dvh-3rem)]"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
          <h2 id="sales-entry-dialog-heading" className="text-lg font-semibold text-slate-900">
            {initialEntry ? "Edit Sales Entry" : "New Sales Entry"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Sales Entry dialog"
            title="Close"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <XMarkIcon aria-hidden="true" className="h-5 w-5" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5" data-sales-entry-scroller="true">
          <SalesEntryForm
            key={initialEntry?.id ?? `${branch.key}:${month}`}
            month={month}
            branch={branch}
            cardTypes={cardTypes}
            initialEntry={initialEntry ?? undefined}
            existingEntryDates={existingEntryDates}
            onClose={onClose}
            onSave={onSave}
            onDelete={initialEntry && onDelete ? () => onDelete(initialEntry.id) : undefined}
            onCreateCardType={onCreateCardType}
          />
        </div>
      </div>
    </div>
  );
}
