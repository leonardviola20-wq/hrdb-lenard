"use client";

import { useRef, useState } from "react";
import { BanknotesIcon, EllipsisVerticalIcon, EyeIcon, PencilSquareIcon, TrashIcon } from "@heroicons/react/24/outline";
import { useDismissableMenu } from "@/components/sss/reports/shared/useDismissableMenu";
import type { ContributionReport } from "@/components/contribution-provider/types";

type Props = {
  report: ContributionReport;
  canEditPayments: boolean;
  onView: () => void;
  onPayment: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export default function SssContributionRowActions({
  report, canEditPayments, onView, onPayment, onEdit, onDelete,
}: Props) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useDismissableMenu(open, menuRef, () => setOpen(false));

  const actionButtonClass = "inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500";
  const closeAndRun = (action: () => void) => {
    setOpen(false);
    action();
  };

  return (
    <div className="inline-flex items-center justify-end gap-1">
      <button type="button" onClick={onView} aria-label={`View ${report.applicableMonth}/${report.applicableYear} contribution report`} title="View report" aria-haspopup="dialog" className={`${actionButtonClass} text-blue-700`}>
        <EyeIcon aria-hidden="true" className="h-4 w-4" />
      </button>
      {canEditPayments && (
        <div ref={menuRef} className="relative">
          <button type="button" onClick={() => setOpen((value) => !value)} aria-label={`Actions for ${report.applicableMonth}/${report.applicableYear} contribution report`} title="Actions" aria-expanded={open} className={actionButtonClass}>
            <EllipsisVerticalIcon aria-hidden="true" className="h-4 w-4" />
          </button>
          {open && (
            <div role="group" aria-label="Contribution report actions" className="absolute right-0 z-30 mt-1 flex min-w-10 flex-col rounded-lg border-slate-200 bg-white p-1 shadow-lg">
              <button type="button" onClick={() => closeAndRun(onPayment)} aria-label={report.payDate ? "Edit payment" : "Record Payment"} title={report.payDate ? "Edit payment" : "Record Payment"} className={actionButtonClass}>
                <BanknotesIcon aria-hidden="true" className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => closeAndRun(onEdit)} aria-label="Edit SSS Report" title="Edit SSS Report" className={actionButtonClass}>
                <PencilSquareIcon aria-hidden="true" className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => closeAndRun(onDelete)} aria-label="Delete report" title="Delete report" className={`${actionButtonClass} text-rose-700 hover:bg-rose-50`}>
                <TrashIcon aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}
      {!canEditPayments && !report.payDate && (
        <button type="button" onClick={onPayment} aria-label="Record Payment" title="Record Payment" className={`${actionButtonClass} border-slate-300 bg-white`}>
          <BanknotesIcon aria-hidden="true" className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
