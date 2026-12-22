"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { SavedEntry, SssReportDraft } from "@/components/payments/sss/reports/shared/types";

import { draftAsRow } from "./paymentsRowAdapter";

export type PaymentsEmployer = {
  id: number;
  name: string;
  shortAddress: string | null;
  longAddress: string | null;
  sss: string | null;
};

export type SssPaymentKind = "CONTRIBUTION" | "LOAN";

export type SssPaymentsRow = {
  id: number;
  /** Drafts and finalized reports share the id space per report type, so the key includes the kind. */
  kind: SssPaymentKind;
  /** Drafts are rows too: they never have a payment date, amount paid or transaction reference. */
  status: "DRAFT" | "REPORT";
  employerName: string;
  employerAddress: string | null;
  employerSssNumber: string | null;
  prn: string;
  applicableMonth: number;
  applicableYear: number;
  amountDue: string;
  amountPaid: string | null;
  paymentType: string | null;
  payDate: string | null;
  sssBranch: string | null;
  transactionReference: string | null;
  employeeCount: number;
  entries: SavedEntry[];
};

async function fetchJson<T>(input: string, init?: RequestInit): Promise<T> {
  const response = await fetch(input, init);
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = data && typeof data === "object" && "error" in data && typeof (data as { error?: unknown }).error === "string"
      ? (data as { error: string }).error
      : "Request failed";
    throw new Error(message);
  }
  return data as T;
}

/** Loads employers and the saved SSS contribution + loan reports for the selected employer. */
export function useSssPaymentsData(selectedEmployerId: string) {
  const [employers, setEmployers] = useState<PaymentsEmployer[]>([]);
  const [employersLoading, setEmployersLoading] = useState(true);
  const [employerError, setEmployerError] = useState("");
  const [rows, setRows] = useState<SssPaymentsRow[]>([]);
  const [loadedEmployerId, setLoadedEmployerId] = useState("");
  const [error, setError] = useState("");
  const [canEditPayments, setCanEditPayments] = useState(false);
  const [reportDrafts, setReportDrafts] = useState<SssReportDraft[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);

  const refresh = useCallback(() => {
    setRefreshing(true);
    setRefreshToken((current) => current + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchJson<{ employers?: PaymentsEmployer[] }>("/api/reports/sss/employers?summary=1", { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(data.employers)) throw new Error("Employer list response is invalid");
        setEmployers(data.employers);
        setEmployerError("");
      })
      .catch((loadError: unknown) => {
        if (!controller.signal.aborted) setEmployerError(loadError instanceof Error ? loadError.message : "Unable to load employers");
      })
      .finally(() => {
        if (!controller.signal.aborted) setEmployersLoading(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!selectedEmployerId) return;
    const controller = new AbortController();
    fetchJson<{ reports?: SssPaymentsReport[]; canEditPayments?: boolean }>(
      `/api/reports/sss?employerId=${encodeURIComponent(selectedEmployerId)}`,
      { cache: "no-store", signal: controller.signal },
    )
      .then((data) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(data.reports)) throw new Error("SSS payments response is invalid");
        setRows(data.reports.map(normalizeRow).filter((row): row is SssPaymentsRow => row !== null));
        setCanEditPayments(data.canEditPayments === true);
        setLoadedEmployerId(selectedEmployerId);
        setError("");
      })
      .catch((loadError: unknown) => {
        if (controller.signal.aborted) return;
        setRows([]);
        setLoadedEmployerId(selectedEmployerId);
        setError(loadError instanceof Error ? loadError.message : "Unable to load SSS payments");
      })
      .finally(() => {
        if (!controller.signal.aborted) setRefreshing(false);
      });
    return () => controller.abort();
  }, [selectedEmployerId, refreshToken]);

  // Drafts are a second list, loaded after mount so the rows above paint first and nothing is set during render.
  // `refreshToken` re-runs this after a report save or draft delete; employer changes cancel the old request.
  useEffect(() => {
    if (!selectedEmployerId) return;
    const controller = new AbortController();
    fetchJson<{ drafts?: SssReportDraft[] }>(
      `/api/reports/sss/drafts?employerId=${encodeURIComponent(selectedEmployerId)}`,
      { cache: "no-store", signal: controller.signal },
    )
      .then((data) => {
        if (!controller.signal.aborted) setReportDrafts(Array.isArray(data.drafts) ? data.drafts : []);
      })
      .catch(() => {
        // Drafts are secondary to the saved reports; a failed load just leaves the draft rows out.
      });
    return () => controller.abort();
  }, [selectedEmployerId, refreshToken]);

  const removeDraft = useCallback((draftId: number) => {
    setReportDrafts((current) => current.filter((item) => item.id !== draftId));
  }, []);

  // Report saves / draft deletes elsewhere dispatch this event; keep the draft rows current.
  useEffect(() => {
    const handleUpdated = () => setRefreshToken((current) => current + 1);
    window.addEventListener("hrdb-sss-records-updated", handleUpdated);
    return () => window.removeEventListener("hrdb-sss-records-updated", handleUpdated);
  }, []);

  const employer = useMemo(
    () => employers.find((item) => String(item.id) === selectedEmployerId) ?? null,
    [employers, selectedEmployerId],
  );

  // Drafts join the report rows so one list shows everything in progress for this employer.
  const allRows = useMemo(() => {
    if (!selectedEmployerId) return [];
    const employerSummary = employer
      ? { name: employer.name, shortAddress: employer.shortAddress, longAddress: employer.longAddress, sss: employer.sss }
      : null;
    const draftRows = reportDrafts
      .filter((draft) => draft.employerId === null || String(draft.employerId) === selectedEmployerId)
      .map((draft) => draftAsRow(draft, employerSummary));
    // Finalized reports and drafts share an id space per kind, so the same row key can collide.
    const seen = new Set<string>();
    return [...rows, ...draftRows].filter((row) => {
      const key = `${row.kind}:${row.status}:${row.id}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [rows, reportDrafts, employer, selectedEmployerId]);

  return {
    employers,
    employersLoading,
    employerError,
    employer,
    loading: Boolean(selectedEmployerId) && loadedEmployerId !== selectedEmployerId,
    rows: allRows,
    error,
    setError,
    canEditPayments,
    reportDrafts: selectedEmployerId ? reportDrafts : [],
    removeDraft,
    refreshing,
    refresh,
  };
}

type SssPaymentsReport = Record<string, unknown> & {
  id?: unknown;
  kind?: unknown;
  status?: unknown;
  employerName?: unknown;
  employerAddress?: unknown;
  employerSssNumber?: unknown;
  prn?: unknown;
  applicableMonth?: unknown;
  applicableYear?: unknown;
  amountDue?: unknown;
  amountPaid?: unknown;
  paymentType?: unknown;
  payDate?: unknown;
  sssBranch?: unknown;
  transactionReference?: unknown;
  entries?: unknown;
};

function text(value: unknown): string {
  return typeof value === "string" ? value : value === null || value === undefined ? "" : String(value);
}

function nullableText(value: unknown): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

export function normalizeRow(value: SssPaymentsReport): SssPaymentsRow | null {
  if (!value || typeof value !== "object") return null;
  if (value.kind !== "CONTRIBUTION" && value.kind !== "LOAN") return null;
  const id = Number(value.id);
  const month = Number(value.applicableMonth);
  const year = Number(value.applicableYear);
  if (!Number.isSafeInteger(id) || !Number.isInteger(month) || !Number.isInteger(year)) return null;
  const entries = Array.isArray(value.entries) ? (value.entries as SavedEntry[]) : [];
  return {
    id,
    kind: value.kind,
    status: value.status === "DRAFT" ? "DRAFT" : "REPORT",
    employerName: text(value.employerName),
    employerAddress: nullableText(value.employerAddress),
    employerSssNumber: nullableText(value.employerSssNumber),
    prn: text(value.prn),
    applicableMonth: month,
    applicableYear: year,
    amountDue: text(value.amountDue) || "0",
    amountPaid: value.amountPaid === null ? null : text(value.amountPaid),
    paymentType: nullableText(value.paymentType),
    payDate: nullableText(value.payDate),
    sssBranch: nullableText(value.sssBranch),
    transactionReference: nullableText(value.transactionReference),
    employeeCount: entries.length,
    entries,
  };
}
