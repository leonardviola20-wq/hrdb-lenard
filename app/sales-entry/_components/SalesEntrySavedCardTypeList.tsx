"use client";

import { useState } from "react";
import { TrashIcon } from "@heroicons/react/24/outline";
import type { SalesEntryCardType, SalesEntryDeleteResult } from "../_hooks/useSalesEntryData";

export function SalesEntrySavedCardTypeList({
  cardTypes,
  onDeleteCardType,
}: {
  cardTypes: SalesEntryCardType[];
  onDeleteCardType?: (id: number) => Promise<SalesEntryDeleteResult>;
}) {
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  async function deleteCardType(cardType: SalesEntryCardType) {
    if (!onDeleteCardType) return;
    if (!window.confirm(`Delete card type "${cardType.name}"? It will no longer appear for new entries.`)) return;
    setDeletingId(cardType.id);
    setError("");
    try {
      const result = await onDeleteCardType(cardType.id);
      if (!result.ok) setError(result.error);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete card type");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section aria-label="Saved card types" className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
      <h3 className="text-sm font-semibold text-slate-900">Saved Card Types</h3>
      {cardTypes.length ? (
        <ul className="divide-y divide-slate-200">
          {cardTypes.map((cardType) => (
            <li key={cardType.id} className="flex items-center justify-between gap-2 py-2 text-sm font-medium text-slate-900 first:pt-0 last:pb-0">
              <span className="min-w-0 break-words">{cardType.name}</span>
              {onDeleteCardType && (
                <button
                  type="button"
                  onClick={() => void deleteCardType(cardType)}
                  disabled={deletingId === cardType.id}
                  aria-label={`Delete ${cardType.name} card type`}
                  title={`Delete ${cardType.name}`}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-800 hover:bg-rose-50 disabled:opacity-50"
                >
                  <TrashIcon aria-hidden="true" className="h-4 w-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-700">No card types saved yet.</p>
      )}
      {error && <p role="alert" className="text-sm font-medium text-rose-800">{error}</p>}
    </section>
  );
}
