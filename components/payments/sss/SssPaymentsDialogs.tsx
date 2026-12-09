"use client";

import { SssListPaymentDialog } from "@/components/sss/reports/dialogs/ListPaymentDialog";
import { SssListReportEditDialog } from "@/components/sss/reports/dialogs/ListReportEditDialog";
import { ViewReportModal } from "@/components/sss/reports/dialogs/ViewReportModal";
import { ReportDeleteDialog } from "@/components/sss/reports/dialogs/ReportDialogs";
import type { SssPaymentsActions } from "./useSssPaymentsActions";
import { rowAsContributionReport } from "./paymentsRowAdapter";

/** Dialogs opened from the Payments / SSS list rows. */
export function SssPaymentsDialogs({ actions }: { actions: SssPaymentsActions }) {
  const {
    notice, setNotice, actionError, setActionError,
    viewReport, setViewReport, paymentReport, setPaymentReport,
    paymentForm, setPaymentForm, editReport, setEditReport,
    deleteTarget, setDeleteTarget, deleting, confirmDelete, refreshRecords,
  } = actions;

  return (
    <>
      {paymentReport && (
        <SssListPaymentDialog
          report={rowAsContributionReport(paymentReport)}
          paymentForm={paymentForm}
          setPaymentForm={setPaymentForm}
          saving={false}
          error={actionError}
          refreshSssRecords={refreshRecords}
          setError={setActionError}
          setNotice={setNotice}
          onSaved={() => { setNotice("Payment details saved."); setPaymentReport(null); }}
          onClose={() => { setActionError(""); setPaymentReport(null); }}
        />
      )}

      {editReport && (
        <SssListReportEditDialog
          report={editReport}
          refreshSssRecords={refreshRecords}
          setNotice={setNotice}
          onSaved={() => { setNotice("The SSS report was updated."); setEditReport(null); }}
          onClose={() => setEditReport(null)}
        />
      )}

      <ReportDeleteDialog
        target={deleteTarget}
        saving={deleting}
        error={actionError}
        onCancel={() => { if (!deleting) setDeleteTarget(null); }}
        onConfirm={() => void confirmDelete()}
      />

      {viewReport && <ViewReportModal report={viewReport} onClose={() => setViewReport(null)} />}

      {notice && (
        <div role="status" className="benefit-report-notice benefit-report-notice-success fixed inset-x-4 bottom-5 z-[100] mx-auto max-w-lg bg-white font-medium shadow-xl">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")} className="shrink-0 font-semibold text-emerald-800 underline underline-offset-2">Dismiss</button>
        </div>
      )}
    </>
  );
}
