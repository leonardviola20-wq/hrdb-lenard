"use client";

import { useState } from "react";
import { SssListPaymentDialog } from "@/components/payments/sss/reports/dialogs/ListPaymentDialog";
import { SssListReportEditDialog } from "@/components/payments/sss/reports/dialogs/ListReportEditDialog";
import { ViewReportModal } from "@/components/payments/sss/reports/dialogs/ViewReportModal";
import { PaymentAlreadyRecordedDialog, ReportDeleteDialog } from "@/components/payments/sss/reports/dialogs/ReportDialogs";
import { hasSssReportRecordedPayment, isSssReportPaid, isSssReportPaidAndPosted } from "@/lib/sssReportPaymentStatus";
import type { SssPaymentsActions } from "./useSssPaymentsActions";
import { rowAsContributionReport } from "./paymentsRowAdapter";
import type { Report } from "@/components/payments/sss/reports/shared/types";

/** Dialogs opened from the Payments / SSS list rows. */
export function SssPaymentsDialogs({
  actions,
  canEditPayments,
}: {
  actions: SssPaymentsActions;
  canEditPayments: boolean;
}) {
  const [paymentUpdateTarget, setPaymentUpdateTarget] = useState<Report | null>(null);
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
          paymentAction={hasSssReportRecordedPayment(paymentReport) ? "update" : "record"}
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

      {editReport && canEditPayments && isSssReportPaidAndPosted(editReport) && (
        <SssListReportEditDialog
          report={editReport}
          refreshSssRecords={refreshRecords}
          setNotice={setNotice}
          onSaved={() => { setNotice("The SSS report was updated."); setEditReport(null); }}
          onClose={() => setEditReport(null)}
        />
      )}

      {paymentUpdateTarget && (
        <PaymentAlreadyRecordedDialog
          report={paymentUpdateTarget}
          isPaid={isSssReportPaid(paymentUpdateTarget)}
          onUpdatePayment={() => {
            const report = paymentUpdateTarget;
            setPaymentUpdateTarget(null);
            actions.openPaymentReport(report);
          }}
          onCancel={() => setPaymentUpdateTarget(null)}
        />
      )}

      <ReportDeleteDialog
        target={deleteTarget}
        saving={deleting}
        error={actionError}
        onCancel={() => { if (!deleting) setDeleteTarget(null); }}
        onConfirm={() => void confirmDelete()}
      />

      {viewReport && (
        <ViewReportModal
          report={viewReport}
          onClose={() => setViewReport(null)}
          printPlacement="header"
          printDisabled={!hasSssReportRecordedPayment(viewReport)}
          canAddPayment={canEditPayments || !hasSssReportRecordedPayment(viewReport)}
          canUpdate={canEditPayments && isSssReportPaidAndPosted(viewReport)}
          canDelete={canEditPayments}
          onAddPayment={() => {
            setViewReport(null);
            if (hasSssReportRecordedPayment(viewReport)) setPaymentUpdateTarget(viewReport);
            else actions.openPaymentReport(viewReport);
          }}
          onUpdate={() => {
            setViewReport(null);
            if (!canEditPayments || !isSssReportPaidAndPosted(viewReport)) return;
            actions.openEditReport(viewReport);
          }}
          onDelete={() => {
            setViewReport(null);
            setDeleteTarget(viewReport);
          }}
        />
      )}

      {notice && (
        <div role="status" className="benefit-report-notice benefit-report-notice-success fixed inset-x-4 bottom-5 z-[100] mx-auto max-w-lg bg-white font-medium shadow-xl">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")} className="shrink-0 font-semibold text-emerald-800 underline underline-offset-2">Dismiss</button>
        </div>
      )}
    </>
  );
}
