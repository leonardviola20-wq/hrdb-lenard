"use client";

import { useEffect, useState } from "react";
import type { PaymentsAgency } from "@/lib/payments";
import { buildEmployerPaymentSummary, employerSummaryUrl, type EmployerPaymentSummary } from "./employerPaymentSummary";

/** Employer-scoped payment summary for one agency; keyed so a stale employer never renders. */
export function useEmployerPaymentSummary(agency: PaymentsAgency, employerId: string) {
  const key = `${agency}:${employerId}`;
  const [result, setResult] = useState<{ key: string; data?: EmployerPaymentSummary; error?: string }>({ key: "" });

  useEffect(() => {
    if (!employerId) return;
    const controller = new AbortController();
    fetch(employerSummaryUrl(agency, employerId), { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!response.ok) {
          const message = data && typeof data === "object" && "error" in data && typeof data.error === "string"
            ? data.error
            : "Unable to load payment summary";
          throw new Error(message);
        }
        return buildEmployerPaymentSummary(data, agency);
      })
      .then((data) => { if (!controller.signal.aborted) setResult({ key, data }); })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setResult({ key, error: error instanceof Error ? error.message : "Unable to load payment summary" });
        }
      });
    return () => controller.abort();
  }, [agency, employerId, key]);

  return result.key === key ? result : { key };
}
