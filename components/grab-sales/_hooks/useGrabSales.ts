"use client";

import { useCallback, useRef, useState } from "react";
import { sumGrabSaleEntries, type GrabSaleEntry } from "@/lib/grab-sales";

type Filters = {
  month?: number | null;
  year?: number;
  branch?: string;
  employerId?: string;
};

type ListResult = {
  entries: GrabSaleEntry[];
  employers: Array<{ id: number; name: string; branches?: string | null; longAddress?: string | null; shortAddress?: string | null }>;
};

type CreateEntryResult = { ok: true } | { ok: false; error: string };

type CreateInput = {
  date: string;
  numberOfOrders: number;
  orderValue: number;
  merchantPromo: number;
  adjustments: number;
  branch: string | null;
  employerId: number | null;
};

type UseGrabSalesReturn = {
  entries: GrabSaleEntry[];
  employers: Array<{ id: number; name: string; branches?: string | null; longAddress?: string | null; shortAddress?: string | null }>;
  totals: ReturnType<typeof sumGrabSaleEntries>;
  loading: boolean;
  error: string | null;
  fetchEntries: (filters: Filters) => Promise<void>;
  createEntry: (input: CreateInput) => Promise<CreateEntryResult>;
  updateEntry: (id: number, input: CreateInput) => Promise<CreateEntryResult>;
  deleteEntry: (id: number) => Promise<CreateEntryResult>;
  setError: (error: string | null) => void;
};

export function useGrabSales(): UseGrabSalesReturn {
  const [entries, setEntries] = useState<GrabSaleEntry[]>([]);
  const [employers, setEmployers] = useState<Array<{ id: number; name: string; branches?: string | null; longAddress?: string | null; shortAddress?: string | null }>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const totals = sumGrabSaleEntries(entries);

  const fetchEntries = useCallback(async (filters: Filters) => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const sp = new URLSearchParams();
      if (filters.month) sp.set("month", String(filters.month));
      if (filters.year) sp.set("year", String(filters.year));
      if (filters.branch) sp.set("branch", filters.branch);
      if (filters.employerId) sp.set("employerId", filters.employerId);
      const res = await fetch(`/api/grab-sales?${sp}`, { cache: "no-store" });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || "Unable to load sales entries");
      const data = (await res.json()) as ListResult;
      if (requestId !== requestIdRef.current) return; // a newer request won; drop this stale result
      setEntries(data.entries ?? []);
      setEmployers(data.employers ?? []);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setError(err instanceof Error ? err.message : "Unable to load sales entries");
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, []);

  const createEntry = useCallback(
    async (input: CreateInput): Promise<CreateEntryResult> => {
      setError(null);
      try {
        const res = await fetch("/api/grab-sales", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(data?.error || "Unable to create sales entry");
        return { ok: true };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unable to create sales entry";
        return { ok: false, error: message };
      }
    },
    []
  );

  const updateEntry = useCallback(async (id: number, input: CreateInput): Promise<CreateEntryResult> => {
    try {
      const res = await fetch(`/api/grab-sales/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "Unable to update sales entry");
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "Unable to update sales entry" };
    }
  }, []);

  const deleteEntry = useCallback(async (id: number): Promise<CreateEntryResult> => {
    try {
      const res = await fetch(`/api/grab-sales/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "Unable to delete sales entry");
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "Unable to delete sales entry" };
    }
  }, []);

  return {
    entries,
    employers,
    totals,
    loading,
    error,
    fetchEntries,
    createEntry,
    updateEntry,
    deleteEntry,
    setError,
  };
}
