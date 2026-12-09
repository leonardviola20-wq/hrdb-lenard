"use client";

import { useEffect, useState } from "react";
import type { PaymentsEmployerOption } from "./PaymentsEmployerSelect";

/**
 * Loads the employer roster used by the Payments employer filter.
 * Every agency reads the same scoped list, so Pag-IBIG and PhilHealth can honour
 * the shared selector without their own employer endpoints.
 */
export function usePaymentsEmployers() {
  const [employers, setEmployers] = useState<PaymentsEmployerOption[]>([]);
  const [employersLoading, setEmployersLoading] = useState(true);
  const [employersError, setEmployersError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/reports/sss/employers?summary=1", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const data = (await response.json().catch(() => null)) as { employers?: PaymentsEmployerOption[]; error?: string } | null;
        if (!response.ok) throw new Error(data?.error || "Unable to load employers");
        if (!Array.isArray(data?.employers)) throw new Error("Employer list response is invalid");
        return data.employers;
      })
      .then((loaded) => {
        if (controller.signal.aborted) return;
        setEmployers(loaded);
        setEmployersError("");
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setEmployersError(error instanceof Error ? error.message : "Unable to load employers");
      })
      .finally(() => {
        if (!controller.signal.aborted) setEmployersLoading(false);
      });
    return () => controller.abort();
  }, []);

  return { employers, employersLoading, employersError };
}
