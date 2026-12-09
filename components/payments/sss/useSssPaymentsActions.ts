"use client";

import { useCallback, useState } from "react";
import type { PaymentFormState, Report } from "@/components/sss/reports/shared/types";
import { useAutoDismissNotice } from "@/hooks/useAutoDismissNotice";
import { deleteReport as deleteReportRoutine } from "@/components/sss/reports/routines/reportCrud";
import type { SssPaymentsRow } from "./useSssPaymentsData";
import { rowAsReport } from "./paymentsRowAdapter";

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

  const openPayment = useCallback((row: SssPaymentsRow) => {
    const report = rowAsReport(row);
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

  const openEdit = useCallback((row: SssPaymentsRow) => {
    if (row.kind !== "CONTRIBUTION") {
      setViewReport(rowAsReport(row));
      return;
    }
    setActionError("");
    setEditReport(rowAsReport(row));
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
    openPayment, openEdit,
  };
}

export type SssPaymentsActions = ReturnType<typeof useSssPaymentsActions>;
