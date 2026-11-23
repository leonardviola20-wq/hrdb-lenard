export const SESSION_IDLE_TIMEOUT_MS = 5 * 60 * 1000;
export const SESSION_WARNING_THRESHOLD_MS = SESSION_IDLE_TIMEOUT_MS - 60 * 1000;
export const SESSION_TOKEN_LIFETIME_SECONDS = SESSION_IDLE_TIMEOUT_MS / 1000;
export const SESSION_REFRESH_THROTTLE_MS = 10 * 1000;
export const SESSION_ACTIVITY_STORAGE_KEY = "hrdb-session-last-activity";
export const SESSION_RENEWAL_STORAGE_KEY = "hrdb-session-last-renewal";

export type SessionIdlePhase = "active" | "warning" | "expired";

export function getSessionIdlePhase(lastActivityAt: number, now: number): SessionIdlePhase {
  const idleDuration = Math.max(0, now - lastActivityAt);
  if (idleDuration >= SESSION_IDLE_TIMEOUT_MS) return "expired";
  if (idleDuration >= SESSION_WARNING_THRESHOLD_MS) return "warning";
  return "active";
}
