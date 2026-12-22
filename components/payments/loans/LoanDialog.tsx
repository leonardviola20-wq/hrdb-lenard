"use client";

import { XMarkIcon } from "@heroicons/react/24/outline";
import type { LoanEmployee, LoanRow } from "@/app/actions/loans";
import LoanDetailsForm from "@/components/payments/loans/LoanDetailsForm";

type Props = {
  employees: LoanEmployee[];
  provider: LoanRow["provider"];
  editingLoan?: LoanRow;
  initialEmployeeId?: number;
  onClose: () => void;
  onSaved: () => void;
};

export default function LoanDialog({ employees, provider, editingLoan, initialEmployeeId, onClose, onSaved }: Props) {
  const providerName = provider === "PAGIBIG" ? "Pag-IBIG" : "SSS";
  const initialEmployee = employees.find((employee) => employee.id === initialEmployeeId);
  // Names for employees no longer in the active lookup, so edit mode can still
  // show and keep their selection instead of silently resetting it.
  const extraEmployeeNames = new Map<number, string>(
    editingLoan?.employeeId && !employees.some((employee) => employee.id === editingLoan.employeeId)
      ? [[editingLoan.employeeId, editingLoan.employeeName]]
      : [],
  );

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="loan-dialog-heading"
          className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        >
          <header className="page-header-surface flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div className="min-w-0">
              <h2 id="loan-dialog-heading" className="text-lg font-bold text-slate-900">
                {editingLoan ? "Edit Loan" : `Add ${providerName} Loan`}
              </h2>
              <p className="mt-1 text-sm text-slate-700">
                {editingLoan ? "Review and update the loan account." : `Enter the ${providerName} loan details below.`}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close loan dialog"
                title="Close"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-700 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <XMarkIcon aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
            <LoanDetailsForm
              employees={employees}
              provider={provider}
              editingLoan={editingLoan}
              initialEmployeeId={initialEmployee?.id}
              lockEmployeeSelection={initialEmployee !== undefined}
              extraEmployeeNames={extraEmployeeNames}
              onSaved={onSaved}
              onCancel={onClose}
            />
          </div>
        </div>
      </div>
    </>
  );
}
