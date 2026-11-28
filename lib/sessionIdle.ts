export const SESSION_IDLE_TIMEOUT_MS = 5 * 60 * 1000;
export const SESSION_WARNING_THRESHOLD_MS = SESSION_IDLE_TIMEOUT_MS - 60 * 1000;
export const SESSION_TOKEN_LIFETIME_SECONDS = SESSION_IDLE_TIMEOUT_MS / 1000;
export const SESSION_REFRESH_THROTTLE_MS = 10 * 1000;
export const SESSION_ACTIVITY_STORAGE_KEY = "hrdb-session-last-activity";
export const SESSION_RENEWAL_STORAGE_KEY = "hrdb-session-last-renewal";

export type SessionIdlePhase = "active" | "warning" | "expired";

/**
 * Records user activity for the session idle clock from outside the input-event
 * pipeline (e.g. triggering a print). Writes both shared storage keys so the
 * activity timers of every open tab are reset and the rolling token can be
 * renewed by that tab's SessionIdleController.
 */
export function recordSessionActivity(): void {
  const now = String(Date.now());
  try {
    window.localStorage.setItem(SESSION_ACTIVITY_STORAGE_KEY, now);
    window.localStorage.setItem(SESSION_RENEWAL_STORAGE_KEY, now);
  } catch (error) {
    console.error("Unable to record session activity:", error);
  }
}

export function getSessionIdlePhase(lastActivityAt: number, now: number): SessionIdlePhase {
  const idleDuration = Math.max(0, now - lastActivityAt);
  if (idleDuration >= SESSION_IDLE_TIMEOUT_MS) return "expired";
  if (idleDuration >= SESSION_WARNING_THRESHOLD_MS) return "warning";
  return "active";
}
