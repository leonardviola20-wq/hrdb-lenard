"use client";

import { useEffect, useState } from "react";
import { EmployerPaymentHistorySection, type EmployerPaymentHistoryEntry, type EmployerPaymentHistoryState } from "./EmployerPaymentHistorySection";

const HISTORY_LIMIT = 5;

type LoanHistoryState =
  | { employerId: string; status: "loading" }
  | { employerId: string; status: "error"; message: string }
  | { employerId: string; status: "ready"; payments: EmployerPaymentHistoryEntry[] };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function parseLoanPayments(value: unknown): EmployerPaymentHistoryEntry[] {
  if (!isRecord(value) || !Array.isArray(value.payments)) {
    throw new Error("Invalid SSS loan payment history response");
  }

  return value.payments.slice(0, HISTORY_LIMIT).map((item) => {
    if (!isRecord(item)) throw new Error("Invalid SSS loan payment history entry");
    const id = Number(item.id);
    const month = Number(item.applicableMonth);
    const year = Number(item.applicableYear);
    const amountPaid = item.amountPaid;
    if (
      !Number.isSafeInteger(id) || id <= 0
      || !Number.isInteger(month) || month < 1 || month > 12
      || !Number.isInteger(year)
      || (typeof amountPaid !== "string" && typeof amountPaid !== "number")
      || amountPaid === ""
      || !Number.isFinite(Number(amountPaid))
      || typeof item.payDate !== "string" || !item.payDate
    ) {
      throw new Error("Invalid SSS loan payment history entry");
    }

    return {
      id,
      applicableMonth: month,
      applicableYear: year,
      amountPaid: String(amountPaid),
      payDate: item.payDate,
    };
  });
}

export default function EmployerLoanPanel({ employerId }: { employerId: string }) {
  const [state, setState] = useState<LoanHistoryState>({ employerId, status: "loading" });
  const currentState: LoanHistoryState = state.employerId === employerId
    ? state
    : { employerId, status: "loading" };

  useEffect(() => {
    const controller = new AbortController();
    const endpoint = `/api/reports/sss?view=payments&kind=LOAN&employerId=${encodeURIComponent(employerId)}`;

    fetch(endpoint, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const data: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          const message = isRecord(data) && typeof data.error === "string"
            ? data.error
            : "Unable to load SSS loan payment history";
          throw new Error(message);
        }
        return parseLoanPayments(data);
      })
      .then((payments) => {
        if (!controller.signal.aborted) setState({ employerId, status: "ready", payments });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setState({
            employerId,
            status: "error",
            message: error instanceof Error ? error.message : "Unable to load SSS loan payment history",
          });
        }
      });

    return () => controller.abort();
  }, [employerId]);

  const historyState: EmployerPaymentHistoryState = currentState.status === "ready"
    ? {
        status: "ready",
        history: currentState.payments,
        emptyMessage: "No SSS loan payment history.",
      }
    : currentState.status === "error"
      ? { status: "error", message: currentState.message }
      : { status: "loading", message: "Loading loan payment history..." };

  return <EmployerPaymentHistorySection title="Loans" state={historyState} />;
}
