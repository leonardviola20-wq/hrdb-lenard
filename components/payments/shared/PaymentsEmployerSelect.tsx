"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDownIcon } from "@heroicons/react/24/outline";

export type PaymentsEmployerOption = { id: number; name: string };

const triggerClass = "flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 text-left text-sm text-slate-900 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:cursor-not-allowed disabled:bg-slate-100";

/**
 * Searchable employer selector used by the Payments module.
 *
 * With `confirmationLabel` set the selector becomes a draft + confirm control:
 * choosing an option stages it and can notify `onDraftChange`; the trailing OK
 * button (or Enter in the search field) hands it to `onConfirm`. Without it the
 * selector keeps the immediate `onChange` behaviour used by the agency pages.
 */
export function PaymentsEmployerSelect({
  employers,
  value,
  onChange,
  onDraftChange,
  disabled = false,
  loading = false,
  confirmationLabel,
  onConfirm,
  errorMessage,
  confirmError,
}: {
  employers: PaymentsEmployerOption[];
  value: string;
  onChange: (employerId: string) => void;
  onDraftChange?: (employerId: string) => void;
  disabled?: boolean;
  loading?: boolean;
  /** Label of the confirm button, e.g. `OK`. Enables draft-then-confirm mode. */
  confirmationLabel?: string;
  onConfirm?: (employerId: string) => void;
  /** Inline hint shown when a confirm is attempted with no staged employer. */
  errorMessage?: string;
  /** Set by the caller to surface a confirm-time failure. */
  confirmError?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [draftState, setDraftState] = useState<{ source: string; value: string }>({ source: value, value });
  const [hint, setHint] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();
  const confirming = Boolean(confirmationLabel);

  // Derive the staged employer from the committed value unless the user staged
  // a different one, so synchronising with `value` needs no effect.
  const draft = draftState.source === value ? draftState.value : value;
  const setDraft = (next: string) => setDraftState({ source: value, value: next });

  const effectiveValue = confirming ? draft : value;
  const selected = employers.find((employer) => String(employer.id) === effectiveValue);
  const filtered = query.trim()
    ? employers.filter((employer) => employer.name.toLowerCase().includes(query.trim().toLowerCase()))
    : employers;

  useEffect(() => {
    if (!open) return;
    const closeOnOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  const choose = (employerId: string) => {
    setHint("");
    if (confirming) {
      setDraft(employerId);
      onDraftChange?.(employerId);
    } else onChange(employerId);
    setOpen(false);
  };

  const confirm = () => {
    if (!confirming || !onConfirm) return;
    if (!draft) {
      setHint(errorMessage || "Select an employer first.");
      return;
    }
    setHint("");
    onConfirm(draft);
  };

  const shownError = hint || confirmError || "";

  return (
    <div ref={rootRef} className={`relative w-full min-w-0 max-w-full ${confirming ? "sm:w-auto" : "sm:w-72"} ${open ? "z-40" : ""}`}>
      <div className={`flex flex-col gap-2 sm:flex-row sm:items-center ${confirming ? "" : "sm:w-72"}`}>
        <button
          type="button"
          role="combobox"
          aria-label="Employer"
          aria-haspopup="listbox"
          aria-controls={listboxId}
          aria-expanded={open}
          disabled={disabled || loading || employers.length === 0}
          onClick={() => {
            setOpen((current) => !current);
            setQuery("");
          }}
          className={`${triggerClass} ${confirming ? "sm:w-72" : ""}`}
        >
          <span className="min-w-0 truncate">
            {loading ? "Loading employers..." : selected?.name ?? "Select an employer"}
          </span>
          <ChevronDownIcon aria-hidden="true" className={`h-4 w-4 shrink-0 text-slate-600 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
        {confirming && (
          <button
            type="button"
            onClick={confirm}
            disabled={disabled || loading || employers.length === 0}
            className="h-10 shrink-0 rounded-lg bg-[#172554] px-4 text-sm font-semibold text-white transition hover:bg-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {confirmationLabel}
          </button>
        )}
      </div>
      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 w-full min-w-0 rounded-lg border border-slate-200 bg-white shadow-xl sm:w-72">
          <div className="border-b border-slate-100 p-2">
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  if (confirming && draft) confirm();
                }
              }}
              placeholder="Search employer..."
              aria-label="Search employer"
              className="h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <ul id={listboxId} role="listbox" aria-label="Employers" className="max-h-64 overflow-y-auto overscroll-contain p-1">
            {filtered.map((employer) => (
              <li key={employer.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={String(employer.id) === effectiveValue}
                  onClick={() => choose(String(employer.id))}
                  className={`flex min-h-9 w-full items-center truncate rounded-md px-3 py-2 text-left text-sm ${String(employer.id) === effectiveValue ? "bg-blue-50 font-semibold text-blue-900" : "text-slate-700 hover:bg-slate-50"
                    }`}
                >
                  {employer.name}
                </button>
              </li>
            ))}
            {filtered.length === 0 && <li className="px-3 py-3 text-sm text-slate-600">No employers match “{query}”.</li>}
          </ul>
        </div>
      )}
      {shownError && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-rose-700">{shownError}</p>
      )}
    </div>
  );
}
