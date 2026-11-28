"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { recordSessionActivity } from "@/lib/sessionIdle";
import {
  buildGrabSalesComparison,
  type GrabSaleComparisonRow,
  type GrabSaleDateRange,
  type GrabSaleEntry,
} from "@/lib/grab-sales";

export type GrabSalesComparisonView = {
  branchA: string;
  branchB: string;
  period: GrabSaleDateRange;
};

type UseGrabSalesComparisonOptions = {
  fetchEntriesUrl?: (params: URLSearchParams) => string;
  /**
   * Optional buffer around the selected period. The default (0) fetches exactly
   * the compared range. Note that the list API applies its `branch` filter to
   * range requests, so the hook does not send one: a single ranged fetch serves
   * both comparison sides.
   */
  rangePaddingDays?: number;
};

type UseGrabSalesComparisonReturn = {
  comparison: GrabSaleComparisonRow;
  entries: GrabSaleEntry[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
};

function shiftDate(value: string, days: number): string {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

const defaultFetchEntriesUrl = (params: URLSearchParams) => `/api/grab-sales?${params}`;

/**
 * Loads the entries for one comparison period and derives the branch-vs-branch
 * totals. Owns only data access (latest-request-wins); all presentation lives in
 * the comparison components. A reversed period is not fetched (the view blocks it).
 */
export function useGrabSalesComparison(
  view: GrabSalesComparisonView,
  options: UseGrabSalesComparisonOptions = {},
): UseGrabSalesComparisonReturn {
  const { fetchEntriesUrl = defaultFetchEntriesUrl, rangePaddingDays = 0 } = options;
  const { branchA, branchB, period } = view;

  const [entries, setEntries] = useState<GrabSaleEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const invalidPeriod = !period.start || !period.end || period.start > period.end;

  const load = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    if (invalidPeriod) {
      setEntries([]);
      setLoading(false);
      setError(null);
      return;
    }
    const params = new URLSearchParams({
      start: rangePaddingDays ? shiftDate(period.start, -rangePaddingDays) : period.start,
      end: rangePaddingDays ? shiftDate(period.end, rangePaddingDays) : period.end,
    });
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(fetchEntriesUrl(params), { cache: "no-store" });
      const payload = (await response.json().catch(() => null)) as
        | { entries?: GrabSaleEntry[]; error?: string }
        | null;
      if (!response.ok) throw new Error(payload?.error || "Unable to load sales entries for comparison.");
      if (requestId !== requestIdRef.current) return; // a newer request won; drop this stale result
      setEntries(payload?.entries ?? []);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setEntries([]);
      setError(err instanceof Error ? err.message : "Unable to load sales entries for comparison.");
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, [fetchEntriesUrl, invalidPeriod, period.start, period.end, rangePaddingDays]);

  useEffect(() => {
    // Deferred to a macrotask so the effect body never calls setState
    // synchronously (avoids cascading renders); the cleanup below makes late
    // results for a replaced request no-ops.
    const timer = window.setTimeout(() => void load(), 0);
    return () => {
      window.clearTimeout(timer);
      requestIdRef.current += 1;
    };
  }, [load]);

  const refresh = useCallback(() => {
    // A manual Refresh is meaningful user work (it also renews the idle session).
    recordSessionActivity();
    void load();
  }, [load]);

  const comparison = buildGrabSalesComparison(entries, { branchA, branchB, period });

  return { comparison, entries, loading, error, refresh };
}
