"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  formatSessionIdleTimeout,
  getSessionIdlePhase,
  readSessionStartedAt,
  SESSION_ACTIVITY_STORAGE_KEY,
  SESSION_REFRESH_THROTTLE_MS,
  SESSION_RENEWAL_STORAGE_KEY,
} from "@/lib/sessionIdle";

type SessionIdleControllerProps = {
  onSessionExpired: () => Promise<void>;
  /** Drives the idle window: admins disconnect sooner than regular users. */
  role?: string | null;
};

function readTimestamp(key: string) {
  try {
    const value = Number(window.localStorage.getItem(key));
    return Number.isFinite(value) ? value : 0;
  } catch (error) {
    console.error(`Unable to read ${key} from local storage:`, error);
    return 0;
  }
}

export function SessionIdleController({ onSessionExpired, role }: SessionIdleControllerProps) {
  const lastActivityAtRef = useRef(0);
  const lastActivityWriteAtRef = useRef(0);
  const lastRenewalAttemptAtRef = useRef(0);
  const renewalInFlightRef = useRef(false);
  const expiredRef = useRef(false);
  const sessionStartedAtRef = useRef(0);
  const [showWarning, setShowWarning] = useState(false);
  const [renewalError, setRenewalError] = useState("");
  const printDialogOpenRef = useRef(false);
  const idleDescription = `You'll be signed out due to inactivity once ${formatSessionIdleTimeout(role)} pass without activity.`;

  // While the browser print dialog is open (or a print snapshot is being
  // taken), no input events fire and the idle clock would otherwise expire the
  // session mid-print. Pausing the idle check keeps the user signed in until
  // the print finishes.
  useEffect(() => {
    const onBeforePrint = () => {
      printDialogOpenRef.current = true;
      setShowWarning(false);
    };
    const onAfterPrint = () => {
      printDialogOpenRef.current = false;
      lastActivityAtRef.current = Math.max(lastActivityAtRef.current, Date.now());
    };
    window.addEventListener("beforeprint", onBeforePrint);
    window.addEventListener("afterprint", onAfterPrint);
    return () => {
      window.removeEventListener("beforeprint", onBeforePrint);
      window.removeEventListener("afterprint", onAfterPrint);
      printDialogOpenRef.current = false;
    };
  }, []);

  const renewSession = useCallback(async () => {
    const now = Date.now();
    const lastAttempt = Math.max(
      lastRenewalAttemptAtRef.current,
      readTimestamp(SESSION_RENEWAL_STORAGE_KEY),
    );
    if (now - lastAttempt < SESSION_REFRESH_THROTTLE_MS || renewalInFlightRef.current) return;

    lastRenewalAttemptAtRef.current = now;
    try {
      window.localStorage.setItem(SESSION_RENEWAL_STORAGE_KEY, String(now));
    } catch (error) {
      console.error("Unable to synchronize session renewal across tabs:", error);
    }

    renewalInFlightRef.current = true;
    try {
      const response = await fetch("/api/session/refresh", {
        method: "POST",
        cache: "no-store",
      });
      if (response.status === 401) {
        // The server refused to renew: either the rolling token lapsed or the
        // 12-hour hard cap was reached. Both mean the session is over.
        if (expiredRef.current) return;
        expiredRef.current = true;
        await onSessionExpired();
        return;
      }
      if (!response.ok) throw new Error("Unable to renew your session.");
      setRenewalError("");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to renew your session.";
      setRenewalError(message);
      console.error("Session renewal failed:", error);
    } finally {
      renewalInFlightRef.current = false;
    }
  }, [onSessionExpired]);

  const recordActivity = useCallback(() => {
    if (expiredRef.current) return;
    const now = Date.now();
    lastActivityAtRef.current = now;
    setShowWarning(false);

    if (now - lastActivityWriteAtRef.current >= 1000) {
      try {
        window.localStorage.setItem(SESSION_ACTIVITY_STORAGE_KEY, String(now));
        lastActivityWriteAtRef.current = now;
      } catch (error) {
        console.error("Unable to synchronize activity across tabs:", error);
      }
    }

    void renewSession();
  }, [renewSession]);

  useEffect(() => {
    const now = Date.now();
    lastActivityAtRef.current = now;
    lastActivityWriteAtRef.current = now;
    sessionStartedAtRef.current = readSessionStartedAt(now);
    try {
      window.localStorage.setItem(SESSION_ACTIVITY_STORAGE_KEY, String(now));
    } catch (error) {
      console.error("Unable to initialize shared session activity:", error);
    }
    const initialRenewal = window.setTimeout(() => { void renewSession(); }, 0);

    const onStorage = (event: StorageEvent) => {
      if (event.key !== SESSION_ACTIVITY_STORAGE_KEY || !event.newValue) return;
      const remoteActivityAt = Number(event.newValue);
      if (!Number.isFinite(remoteActivityAt) || remoteActivityAt <= lastActivityAtRef.current) return;
      lastActivityAtRef.current = remoteActivityAt;
      setShowWarning(false);
    };

    const checkIdleState = () => {
      if (printDialogOpenRef.current) return;
      const phase = getSessionIdlePhase(lastActivityAtRef.current, Date.now(), {
        role,
        startedAt: sessionStartedAtRef.current,
      });
      setShowWarning(phase === "warning");
      if (phase === "expired" && !expiredRef.current) {
        expiredRef.current = true;
        void onSessionExpired().catch((error: unknown) => {
          setRenewalError(error instanceof Error ? error.message : "Unable to log out.");
          console.error("Idle session logout failed:", error);
        });
      }
    };

    window.addEventListener("pointerdown", recordActivity, { passive: true });
    window.addEventListener("pointermove", recordActivity, { passive: true });
    window.addEventListener("keydown", recordActivity);
    window.addEventListener("touchstart", recordActivity, { passive: true });
    window.addEventListener("wheel", recordActivity, { passive: true });
    window.addEventListener("scroll", recordActivity, { capture: true, passive: true });
    window.addEventListener("storage", onStorage);
    const timer = window.setInterval(checkIdleState, 1000);

    return () => {
      window.removeEventListener("pointerdown", recordActivity);
      window.removeEventListener("pointermove", recordActivity);
      window.removeEventListener("keydown", recordActivity);
      window.removeEventListener("touchstart", recordActivity);
      window.removeEventListener("wheel", recordActivity);
      window.removeEventListener("scroll", recordActivity, true);
      window.removeEventListener("storage", onStorage);
      window.clearInterval(timer);
      window.clearTimeout(initialRenewal);
    };
  }, [onSessionExpired, recordActivity, renewSession, role]);

  return (
    <>
      {renewalError && (
        <div role="alert" className="fixed right-4 top-4 z-[110] max-w-sm rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 shadow-lg">
          {renewalError}
        </div>
      )}
      {showWarning && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="idle-session-warning-title"
            aria-describedby="idle-session-warning-description"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h2 id="idle-session-warning-title" className="text-lg font-bold text-slate-900">
              Are you still there?
            </h2>
            <p id="idle-session-warning-description" className="mt-2 text-sm leading-6 text-slate-700">
              {idleDescription}
            </p>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={recordActivity}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Stay signed in
              </button>
            </div>
          </section>
        </div>
      )}
      <span className="sr-only" aria-live="polite">
        {showWarning ? `${idleDescription} Stay signed in to continue.` : ""}
      </span>
    </>
  );
}
