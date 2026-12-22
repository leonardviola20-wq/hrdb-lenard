"use client";

import { useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { PaymentDialog } from "../dialogs/ReportDialogs";
import { recordListPaymentRequest } from "../routines/reportCrud";
import { contributionReportAsReport } from "../routines/listReportAdapter";
import type { ContributionReport } from "@/components/payments/contributions/types";
import type { PaymentFormState } from "../shared/types";

/** Component: Record Payment dialog opened from the Contribution / SSS list row actions. */
export function SssListPaymentDialog({
  report,
  paymentForm,
  setPaymentForm,
  saving,
  error,
  refreshSssRecords,
  setError,
  setNotice,
  onSaved,
  onClose,
  paymentAction = "record",
}: {
  report: ContributionReport;
  paymentForm: PaymentFormState;
  setPaymentForm: Dispatch<SetStateAction<PaymentFormState>>;
  saving: boolean;
  error: string;
  refreshSssRecords: () => Promise<void>;
  setError: (message: string) => void;
  setNotice: (message: string) => void;
  onSaved?: () => void;
  onClose: () => void;
  paymentAction?: "record" | "update";
}) {
  const [submitting, setSubmitting] = useState(false);
  const busy = saving || submitting;
  const reportForDialog = contributionReportAsReport(report);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    const saved = await recordListPaymentRequest(report.id, paymentForm, { refreshSssRecords, setError, setNotice });
    setSubmitting(false);
    if (saved) onSaved?.();
  };

  return (
    <PaymentDialog
      report={reportForDialog}
      paymentForm={paymentForm}
      setPaymentForm={setPaymentForm}
      saving={busy}
      error={error}
      mode={paymentAction}
      onSubmit={(event) => void onSubmit(event)}
      onClose={onClose}
    />
  );
}
