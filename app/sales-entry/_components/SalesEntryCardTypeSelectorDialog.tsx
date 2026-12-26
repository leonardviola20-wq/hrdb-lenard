"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { XMarkIcon } from "@heroicons/react/24/outline";
import type { SalesEntryCardType, SalesEntryCreateCardTypeResult } from "../_hooks/useSalesEntryData";

export function SalesEntryCardTypeSelectorDialog({
  cardTypes,
  onConfirm,
  onClose,
  onCreateCardType,
}: {
  cardTypes: SalesEntryCardType[];
  onConfirm: (cardType: SalesEntryCardType) => void;
  onClose: () => void;
  onCreateCardType: (name: string) => Promise<SalesEntryCreateCardTypeResult>;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const selectRef = useRef<HTMLSelectElement>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [selectedCardId, setSelectedCardId] = useState(() => cardTypes[0]?.id ?? 0);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!addOpen) return;
    nameInputRef.current?.focus();
  }, [addOpen]);

  const hasCardTypes = cardTypes.length > 0;

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (hasCardTypes) selectRef.current?.focus();
    else dialogRef.current?.focus();

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const dialogs = document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"]');
      if (dialogs.item(dialogs.length - 1) !== dialogRef.current) return;
      event.preventDefault();
      onCloseRef.current();
    }

    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      previousFocus?.focus();
    };
  }, [hasCardTypes]);

  function confirmSelectedCard() {
    const card = cardTypes.find((item) => item.id === selectedCardId) ?? cardTypes[0];
    if (card) onConfirm(card);
  }

  function handleSelectKeyDown(event: React.KeyboardEvent<HTMLSelectElement>) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    event.stopPropagation();
    confirmSelectedCard();
  }

  function closeAddForm() {
    setAddOpen(false);
    setName("");
    setError("");
  }

  async function saveCardType(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    const trimmed = name.trim();
    if (!trimmed) return;
    setSaving(true);
    setError("");
    try {
      const result = await onCreateCardType(trimmed);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      closeAddForm();
      onConfirm(result.cardType);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to add card type");
    } finally {
      setSaving(false);
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-2 sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        id="sales-entry-card-type-selection-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sales-entry-card-type-selection-heading"
        tabIndex={-1}
        className="flex max-h-[calc(100dvh-1rem)] w-full max-w-md flex-col overflow-hidden rounded-xl bg-white shadow-2xl sm:max-h-[calc(100dvh-3rem)]"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
          <h2 id="sales-entry-card-type-selection-heading" className="text-lg font-semibold text-slate-900">
            Select Card Type
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Select Card Type dialog"
            title="Close"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <XMarkIcon aria-hidden="true" className="h-5 w-5" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          <p className="mb-3 text-sm text-slate-700">Select a card type and press Enter to add it to the payment list.</p>
          {cardTypes.length > 0 ? (
            <label className="block">
              <span className="sr-only">Card type</span>
              <select
                ref={selectRef}
                aria-label="Card type"
                value={selectedCardId}
                onChange={(event) => setSelectedCardId(Number(event.target.value))}
                onKeyDown={handleSelectKeyDown}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              >
                {cardTypes.map((card) => (
                  <option key={card.id} value={card.id}>{card.name}</option>
                ))}
              </select>
            </label>
          ) : (
            <p className="text-sm text-slate-700">No saved card types are available yet.</p>
          )}
          <div className="mt-4 border-t border-slate-200 pt-3">
            {!addOpen ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-slate-700">Card not on the list?</p>
                <button
                  type="button"
                  onClick={() => setAddOpen(true)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  Add Card
                </button>
              </div>
            ) : (
              <form onSubmit={saveCardType} className="space-y-3">
                <label htmlFor="sales-entry-new-card-type" className="block text-sm font-semibold text-slate-700">
                  New card type name
                </label>
                <input
                  ref={nameInputRef}
                  id="sales-entry-new-card-type"
                  value={name}
                  maxLength={60}
                  required
                  onChange={(event) => setName(event.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
                {error && <p role="alert" className="text-sm font-medium text-rose-800">{error}</p>}
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeAddForm}
                    disabled={saving}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving || !name.trim()}
                    className="rounded-lg bg-blue-800 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Save & Add"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
