"use client";

import { useCallback, useState } from "react";
import type { PaymentFormState, Report } from "@/components/payments/sss/reports/shared/types";
import { useAutoDismissNotice } from "@/hooks/useAutoDismissNotice";
import { deleteReport as deleteReportRoutine } from "@/components/payments/sss/reports/routines/reportCrud";

/** Dialog state and handlers for the Payments / SSS list actions. */
export function useSssPaymentsActions({ refresh }: { refresh: () => void }) {
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [viewReport, setViewReport] = useState<Report | null>(null);
  const [paymentReport, setPaymentReport] = useState<Report | null>(null);
  const [editReport, setEditReport] = useState<Report | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Report | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [paymentForm, setPaymentForm] = useState<PaymentFormState>({
    amountPaid: "",
    paymentType: "",
    payDate: "",
    sssBranch: "",
    transactionReference: "",
  });

  useAutoDismissNotice(notice, () => setNotice(""));
  useAutoDismissNotice(actionError, () => setActionError(""));

  const refreshRecords = useCallback(async () => { refresh(); }, [refresh]);

  const openPaymentReport = useCallback((report: Report) => {
    setActionError("");
    setPaymentForm({
      amountPaid: report.amountPaid ?? report.amountDue,
      paymentType: report.paymentType ?? "",
      payDate: report.payDate ? report.payDate.slice(0, 10) : "",
      sssBranch: report.sssBranch ?? "",
      transactionReference: report.transactionReference ?? "",
    });
    setPaymentReport(report);
  }, []);

  const openEditReport = useCallback((report: Report) => {
    setActionError("");
    setEditReport(report);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteReportRoutine(deleteTarget, {
        setReports: () => { },
        setViewReport,
        dismissDeleteTarget: () => setDeleteTarget(null),
        refreshSssRecords: refreshRecords,
        setError: setActionError,
        setNotice,
      });
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, refreshRecords]);

  return {
    notice, setNotice,
    actionError, setActionError,
    viewReport, setViewReport,
    paymentReport, setPaymentReport,
    paymentForm, setPaymentForm,
    editReport, setEditReport,
    deleteTarget, setDeleteTarget,
    deleting, confirmDelete,
    refreshRecords,
    openPaymentReport, openEditReport,
  };
}

export type SssPaymentsActions = ReturnType<typeof useSssPaymentsActions>;
