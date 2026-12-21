"use client";

import { formatEmployeeName } from '@/components/pagibig/contributions/pagibig-reports/shared/format';
import type { Member } from '@/components/pagibig/contributions/pagibig-reports/shared/types';

/** Admin-only confirmation shown before a saved Pag-IBIG account is deleted. */
export function DeleteAccountDialog({
  member,
  year,
  deleting,
  onCancel,
  onDelete,
}: {
  member: Member;
  year: string;
  deleting: boolean;
  onCancel: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-3 sm:p-6"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }}
    >
      <section role="alertdialog" aria-modal="true" aria-labelledby="pagibig-delete-account-title" className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl">
        <h2 id="pagibig-delete-account-title" className="text-lg font-bold text-slate-900">Delete Pag-IBIG Account?</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">
          Delete the {year} Pag-IBIG account of <strong className="text-slate-900">{formatEmployeeName(member)}</strong>? Its savings, MP2, and loan records for this employer and year will be removed. The employee record and saved reports are not affected. This action cannot be undone.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onCancel} disabled={deleting} className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 disabled:opacity-50">Cancel</button>
          <button type="button" onClick={onDelete} disabled={deleting} className="h-10 rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white disabled:opacity-50">{deleting ? "Deleting..." : "Delete Account"}</button>
        </div>
      </section>
    </div>
  );
}
