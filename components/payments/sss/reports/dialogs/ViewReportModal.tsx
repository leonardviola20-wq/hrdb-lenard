"use client";

import { Modal } from "../shared/Modal";
import { ReportMetaLine, ReportSavedView } from "../tables/ReportsTables";
import type { Report } from "../shared/types";
import { BanknotesIcon, PencilSquareIcon, PrinterIcon, TrashIcon, XMarkIcon } from "@heroicons/react/24/outline";

/** Component: read-only view of a saved SSS report with payment details. */
export function ViewReportModal(props: {
  report: Report;
  onClose: () => void;
  printPlacement?: "header" | "footer";
  printDisabled?: boolean;
  canAddPayment?: boolean;
  canUpdate?: boolean;
  canDelete?: boolean;
  onAddPayment?: () => void;
  onUpdate?: () => void;
  onDelete?: () => void;
  /** A draft viewed here can be continued/updated by whoever opened it. */
  isDraft?: boolean;
}) {
  const isContribution = props.report.kind === "CONTRIBUTION";
  const printButton = (
    <button
      type="button"
      onClick={() => window.print()}
      disabled={props.printDisabled}
      aria-label={`Print ${isContribution ? "contribution" : "loan"} report`}
      title={`Print ${isContribution ? "contribution" : "loan"} report`}
      className="hidden h-10 shrink-0 items-center gap-1.5 rounded-lg bg-violet-700 px-4 text-sm font-semibold text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-violet-700 sm:inline-flex print:hidden"
    >
      <PrinterIcon className="h-4 w-4" aria-hidden="true" />
      Print
    </button>
  );

  return (
    <Modal
      title={`SSS ${props.report.kind === "CONTRIBUTION" ? "Contribution" : "Loan"} ${props.isDraft ? "Draft" : "Report"}`}
      subtitle=""
      headerContent={
        <div className={`${isContribution ? "sss-contribution-report-modal-header" : "sss-loan-report-modal-header"} mt-3 w-[calc(100%_+_2rem)] border-t border-slate-200 pt-2`}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <p className="font-mono text-base font-bold leading-snug text-slate-900">{props.report.employerSssNumber || "Not set"}</p>
              <p className="text-sm font-semibold leading-snug text-slate-900">{props.report.employerName}</p>
              <p className="text-xs leading-relaxed text-slate-700">{props.report.employerAddress || "Address not set"}</p>
            </div>
            {props.printPlacement === "header" && printButton}
          </div>
        </div>
      }
      onClose={props.onClose}
      wide
      printOnly
      printOverlayId={props.report.kind === "CONTRIBUTION" ? "sss-contribution-report-print-overlay" : "sss-loan-report-print-overlay"}
      footer={
        <div className={`${isContribution ? "sss-contribution-report-footer" : "sss-loan-report-footer"} flex shrink-0 flex-col gap-3 border-t border-slate-200 bg-white px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-7 print:hidden`}>
          <div className={`min-w-0 break-words ${isContribution ? "text-[11px]" : "text-sm"} leading-snug text-slate-700`}>
            <ReportMetaLine report={props.report} />
          </div>
          <div className="flex shrink-0 flex-wrap justify-end gap-2">
            {props.printPlacement !== "header" && printButton}
            {props.canDelete && props.onDelete && (
              <button
                type="button"
                onClick={props.onDelete}
                aria-label={`Delete ${isContribution ? "contribution" : "loan"} ${props.isDraft ? "draft" : "report"}`}
                title={props.isDraft ? "Delete draft" : "Delete report"}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-rose-300 bg-white text-sm font-semibold text-rose-700 hover:bg-rose-50 sm:w-auto sm:gap-1.5 sm:px-4"
              >
                <TrashIcon className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Delete</span>
              </button>
            )}
            {props.canAddPayment && props.onAddPayment && (
              <button
                type="button"
                onClick={props.onAddPayment}
                aria-label="Add Payment"
                title="Add Payment"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 sm:w-auto sm:gap-1.5 sm:px-4"
              >
                <BanknotesIcon className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Add Payment</span>
              </button>
            )}
            {props.canUpdate && props.onUpdate && (
              <button type="button" onClick={props.onUpdate} className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                <PencilSquareIcon className="h-4 w-4" aria-hidden="true" />
                {props.isDraft ? "Continue Draft" : "Update"}
              </button>
            )}
            <button
              type="button"
              onClick={props.onClose}
              aria-label="Close"
              title="Close"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:w-auto sm:gap-1.5 sm:px-5"
            >
              <XMarkIcon className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Close</span>
            </button>
          </div>
        </div>
      }
    >
      <ReportSavedView report={props.report} />
    </Modal>
  );
}
