"use client";

import { CheckCircleIcon } from "@heroicons/react/24/outline";
import { useAttendanceDialog } from "./hooks/useAttendanceDialog";
import type { AttendanceNotice } from "./hooks/useAttendanceReport";

type NoticeDialogProps = {
  notice: AttendanceNotice;
  onClose: () => void;
};

export function AttendanceNoticeDialog({ notice, onClose }: NoticeDialogProps) {
  const okRef = useAttendanceDialog<HTMLButtonElement>(true, onClose);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="upload-notice-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md rounded-xl bg-white p-6 text-left shadow-xl"
      >
        <div className="flex items-center gap-2">
          <CheckCircleIcon className="h-6 w-6 text-emerald-600" />
          <h2 id="upload-notice-title" className="text-lg font-semibold text-slate-900">{notice.title}</h2>
        </div>
        <p className="mt-3 text-sm text-slate-700">{notice.message}</p>
        <div className="mt-4 flex justify-end">
          <button
            ref={okRef}
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#172554] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900"
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
}

type DeleteDialogProps = {
  totalImported: number | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function AttendanceDeleteDialog({ totalImported, deleting, onCancel, onConfirm }: DeleteDialogProps) {
  const cancelRef = useAttendanceDialog<HTMLButtonElement>(true, () => {
    if (!deleting) onCancel();
  });
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={() => { if (!deleting) onCancel(); }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-records-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md rounded-xl bg-white p-6 text-left shadow-xl"
      >
        <h2 id="delete-records-title" className="text-lg font-semibold text-slate-900">Delete all uploaded records?</h2>
        <p className="mt-2 text-sm text-slate-600">
          This will permanently remove every uploaded attendance record ({totalImported?.toLocaleString() ?? 0} punches),
          attendance day, and import history. This action cannot be undone.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
          >
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
