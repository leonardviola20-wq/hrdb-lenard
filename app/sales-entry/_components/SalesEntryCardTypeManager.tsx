"use client";

import { useEffect, useRef, useState } from "react";
import { useAutoDismissNotice } from "@/hooks/useAutoDismissNotice";
import type { SalesEntryCardType, SalesEntryCreateCardTypeResult, SalesEntryDeleteResult } from "../_hooks/useSalesEntryData";
import { SalesEntrySavedCardTypeList } from "./SalesEntrySavedCardTypeList";

export function SalesEntryCardTypeManager({
  cardTypes,
  onCreateCardType,
  onDeleteCardType,
}: {
  cardTypes: SalesEntryCardType[];
  onCreateCardType: (name: string) => Promise<SalesEntryCreateCardTypeResult>;
  onDeleteCardType?: (id: number) => Promise<SalesEntryDeleteResult>;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const nameInputRef = useRef<HTMLInputElement>(null);

  useAutoDismissNotice(notice, () => setNotice(""));

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    nameInputRef.current?.focus();

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        setName("");
        setError("");
      }
    }

    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      previousFocus?.focus();
    };
  }, [open]);

  function closeDialog() {
    setOpen(false);
    setName("");
    setError("");
  }

  async function saveCardType(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const result = await onCreateCardType(name.trim());
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setNotice(`Card type "${result.cardType.name}" saved.`);
      closeDialog();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to add card type");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setNotice("");
          setOpen(true);
        }}
        className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-slate-50"
      >
        Cards
      </button>
      {notice && <p role="status" className="self-center text-sm font-medium text-emerald-800">{notice}</p>}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-2 sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDialog();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="sales-entry-card-type-heading"
            className="w-full max-w-md rounded-xl bg-white shadow-2xl"
          >
            <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
              <h2 id="sales-entry-card-type-heading" className="text-lg font-semibold text-slate-900">
                Add Card Type
              </h2>
              <button
                type="button"
                onClick={closeDialog}
                aria-label="Close Add Card dialog"
                title="Close"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                Close
              </button>
            </header>
            <div className="max-h-[calc(100dvh-12rem)] space-y-4 overflow-y-auto p-4">
              <SalesEntrySavedCardTypeList cardTypes={cardTypes} onDeleteCardType={onDeleteCardType} />
              <form onSubmit={saveCardType} className="space-y-4">
                <div className="space-y-1">
                  <label htmlFor="sales-entry-card-type-name" className="block text-sm font-semibold text-slate-700">
                    Card type name
                  </label>
                  <input
                    ref={nameInputRef}
                    id="sales-entry-card-type-name"
                    value={name}
                    maxLength={60}
                    required
                    onChange={(event) => setName(event.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                {error && <p role="alert" className="text-sm font-medium text-rose-800">{error}</p>}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={closeDialog}
                    disabled={saving}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving || !name.trim()}
                    className="rounded-lg bg-[#172554] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Save Card"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
