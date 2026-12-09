"use client";

import { useEffect, useRef, useState } from "react";
import { buildEmployerRecord, buildEmployerRoster, type EmployerRosterEntry, type PaymentsEmployerRecord } from "./employerProfile";

const MAX_ATTEMPTS = 3;
const SUMMARY_URL = "/api/employers?summary=1";

type RosterState = { roster: EmployerRosterEntry[]; error: string; loading: boolean };
type EmployerState =
  | { employerId: string; status: "loading" }
  | { employerId: string; status: "error"; message: string }
  | { employerId: string; status: "not-found" }
  | { employerId: string; status: "ready"; employer: PaymentsEmployerRecord };

const loadingState = (employerId: string): EmployerState => ({ employerId, status: "loading" });

/**
 * Loads the employer roster and the one employer selected on the Payments
 * employer page. Every request is cancelled/ignored when the selection changes,
 * so a previous employer can never paint under a new header.
 */
export function usePaymentsEmployerProfile(employerId: string) {
  const [roster, setRoster] = useState<RosterState>({ roster: [], error: "", loading: true });
  const [state, setState] = useState<EmployerState | null>(() => employerId ? loadingState(employerId) : null);
  const [retryToken, setRetryToken] = useState(0);
  const attempts = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch(SUMMARY_URL, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const data = await response.json().catch(() => null) as { employers?: unknown; error?: string } | null;
        if (!response.ok) throw new Error(data?.error || "Unable to load employers");
        return buildEmployerRoster(data?.employers);
      })
      .then((loaded) => {
        if (controller.signal.aborted) return;
        attempts.current = 0;
        setRoster({ roster: loaded, error: "", loading: false });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = error instanceof Error ? error.message : "Unable to load employers";
        if (attempts.current < MAX_ATTEMPTS) {
          attempts.current += 1;
          setRetryToken((current) => current + 1);
          return;
        }
        setRoster({ roster: [], error: message, loading: false });
      });
    return () => controller.abort();
  }, [retryToken]);

  useEffect(() => {
    if (!employerId) return;
    const controller = new AbortController();
    fetch(`${SUMMARY_URL}&employerId=${encodeURIComponent(employerId)}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const data = await response.json().catch(() => null) as { employer?: unknown; error?: string } | null;
        if (response.status === 404) return null;
        if (!response.ok) throw new Error(data?.error || "Unable to load employer");
        return buildEmployerRecord(data?.employer);
      })
      .then((employer) => {
        if (controller.signal.aborted) return;
        setState(employer ? { employerId, status: "ready", employer } : { employerId, status: "not-found" });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({ employerId, status: "error", message: error instanceof Error ? error.message : "Unable to load employer" });
      });
    return () => controller.abort();
  }, [employerId]);

  const employer = state && state.employerId === employerId && state.status === "ready" ? state.employer : null;
  return {
    employers: roster.roster,
    employersLoading: roster.loading,
    employersError: roster.error,
    /** Never returns another employer's record while a different id is loading. */
    employer,
    employerStatus: !employerId ? "idle" as const : state && state.employerId === employerId ? state.status : "loading" as const,
    employerError: state && state.employerId === employerId && state.status === "error" ? state.message : "",
  };
}
