"use client";

import { useCallback, useState } from "react";
import { recordSessionActivity } from "@/lib/sessionIdle";
import type { GrabSaleEntry } from "@/lib/grab-sales";
import type {
  GrabSalesPrintData,
  GrabSalesPrintRequest,
  GrabSalesPrintSnapshot,
} from "@/components/grab-sales/GrabSalesPrintReport";

type EmployerLike = {
  id: number;
  name: string;
  longAddress?: string | null;
  shortAddress?: string | null;
};

type UseGrabSalesPrintOptions = {
  resolveGrabSalePrintAddress?: (
    branch: string | null,
    employers: EmployerLike[],
  ) => string | null;
  fetchEntriesUrl?: (params: URLSearchParams) => string;
  print?: () => void;
};

type UseGrabSalesPrintReturn = {
  printData: GrabSalesPrintSnapshot | null;
  handlePrint: (request: GrabSalesPrintRequest) => Promise<void>;
  clearPrintData: () => void;
};

/**
 * Owns the Grab Sales print lifecycle (SRP): builds the print payload for the
 * requested scope/date range, fetches the scoped entries fresh from the API,
 * mounts the overlay until the print snapshot is taken (`afterprint`, with a
 * 60s safety timeout), and triggers the browser print dialog only once the
 * overlay is committed AND painted.
 */
export function useGrabSalesPrint(
  employers: EmployerLike[],
  options: UseGrabSalesPrintOptions = {},
): UseGrabSalesPrintReturn {
  const {
    resolveGrabSalePrintAddress,
    fetchEntriesUrl = (params) => `/api/grab-sales?${params}`,
    print = () => window.print(),
  } = options;

  const [printData, setPrintData] = useState<GrabSalesPrintSnapshot | null>(null);

  const clearPrintData = useCallback(() => setPrintData(null), []);

  /** Fetches the entries for a print range; null when the request failed. */
  const fetchRangeEntries = useCallback(
    async (
      period: { start: string; end: string },
      scope: { branch?: string; employerId?: string } = {},
    ): Promise<GrabSaleEntry[] | null> => {
      const params = new URLSearchParams({
        start: period.start,
        end: period.end,
        ...(scope.branch ? { branch: scope.branch } : {}),
        ...(scope.employerId ? { employerId: scope.employerId } : {}),
      });
      const response = await fetch(fetchEntriesUrl(params), { cache: "no-store" });
      if (!response.ok) return null;
      const payload = (await response.json().catch(() => null)) as
        | { entries?: GrabSaleEntry[] }
        | null;
      return payload?.entries ?? null;
    },
    [fetchEntriesUrl],
  );

  /**
   * The overlay must be committed AND painted before the print snapshot is
   * captured, and must stay mounted until the dialog closes. The `afterprint`
   * cleanup is attached before any frame is awaited, then two nested frames
   * plus a macrotask guarantee the overlay is on screen before printing.
   * React state updates commit at the end of the current flush; the frame
   * callbacks above can therefore run before the overlay is in the DOM. To
   * stay robust, if the overlay is not yet mounted, wait a short interval and
   * retry instead of dropping the print (the 60s safety clear still applies).
   */
  const armPrint = useCallback(() => {
    const clear = () => setPrintData(null);
    window.addEventListener("afterprint", clear, { once: true });
    window.setTimeout(() => {
      window.removeEventListener("afterprint", clear);
      clear();
    }, 60_000);
    const tryPrint = (attempt: number) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          window.setTimeout(() => {
            if (document.getElementById("grab-sales-print-overlay")) {
              print();
            } else if (attempt < 20) {
              window.setTimeout(() => tryPrint(attempt + 1), 25);
            }
          }, 0);
        });
      });
    };
    tryPrint(0);
  }, [print]);

  const handlePrint = useCallback(
    async (request: GrabSalesPrintRequest) => {
      const { scope, period } = request;
      // Printing counts as meaningful user work: reset the idle clock in every
      // tab and let the rolling session token renew (print dialogs generate no
      // input events, which previously let the session expire mid-print).
      recordSessionActivity();

      // A comparison request carries both branches; the whole range is fetched
      // once and buildGrabSalesComparison splits it per branch in the report.
      // Its snapshot is built from the same fetch (or reuses the already-loaded
      // on-screen entries, which cover the same period).
      if ("branchA" in request) {
        const current = request.entries ?? (await fetchRangeEntries(period));
        if (!current) return;
        setPrintData({ ...request, entries: current });
        armPrint();
        return;
      }

      const { branch, employerId } = request;
      const entries = await fetchRangeEntries(period, { branch, employerId });
      if (!entries) return;
      const selectedEmployer = employers.find((employer) => String(employer.id) === employerId);

      const data: GrabSalesPrintData = {
        scope,
        period,
        branch: branch || null,
        employerName: selectedEmployer?.name ?? null,
        // Address comes from the Employers data by selected branch (Arya 2 → Arya Level 1, etc.);
        // fall back to the selected employer's own address, then "Address not set" in the report.
        employerAddress:
          (resolveGrabSalePrintAddress?.(branch || null, employers))
          ?? (selectedEmployer?.longAddress || selectedEmployer?.shortAddress)
          ?? null,
        entries,
      };

      setPrintData(data);
      armPrint();
    },
    [employers, resolveGrabSalePrintAddress, fetchRangeEntries, armPrint],
  );

  return { printData, handlePrint, clearPrintData };
}
