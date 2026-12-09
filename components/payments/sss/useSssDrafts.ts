"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { SssReportDraft } from "@/components/sss/reports/shared/types";

/** Saved SSS contribution drafts for one employer (list side of the draft editor). */
export function useSssDrafts(employerId: string) {
  const [drafts, setDrafts] = useState<SssReportDraft[]>([]);
  const [loadedEmployerId, setLoadedEmployerId] = useState("");
  const [error, setError] = useState("");
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    if (!employerId) return;
    const controller = new AbortController();
    fetch(`/api/reports/sss/drafts?employerId=${encodeURIComponent(employerId)}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const data = await response.json() as { drafts?: SssReportDraft[]; error?: string };
        if (!response.ok) throw new Error(data.error || "Unable to load SSS report drafts");
        if (!Array.isArray(data.drafts)) throw new Error("SSS report drafts response is invalid");
        return data.drafts;
      })
      .then((rows) => {
        if (controller.signal.aborted) return;
        setDrafts(rows);
        setLoadedEmployerId(employerId);
        setError("");
      })
      .catch((loadError: unknown) => {
        if (controller.signal.aborted) return;
        setDrafts([]);
        setLoadedEmployerId(employerId);
        setError(loadError instanceof Error ? loadError.message : "Unable to load SSS report drafts");
      });
    return () => controller.abort();
  }, [employerId, refreshToken]);

  const refresh = useCallback(() => setRefreshToken((current) => current + 1), []);

  /** Deletes one draft, then reloads the list. */
  const remove = useCallback(async (draftId: number) => {
    const response = await fetch(`/api/reports/sss/drafts/${draftId}`, { method: "DELETE" });
    if (!response.ok) {
      const data = await response.json().catch(() => null) as { error?: string } | null;
      throw new Error(data?.error || "Unable to delete this SSS report draft");
    }
    setDrafts((current) => current.filter((draft) => draft.id !== draftId));
  }, []);

  const contributionDrafts = useMemo(
    () => drafts
      .filter((draft) => draft.kind === "CONTRIBUTION" && String(draft.employerId) === employerId)
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)),
    [drafts, employerId],
  );

  return {
    drafts: employerId ? contributionDrafts : [],
    loading: Boolean(employerId) && loadedEmployerId !== employerId,
    error,
    refresh,
    remove,
  };
}
