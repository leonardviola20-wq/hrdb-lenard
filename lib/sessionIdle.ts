/**
 * Session idle configuration and helpers.
 *
 * Two independent limits decide when a signed-in user is disconnected:
 *
 *  1. Idle timeout — no keyboard/pointer/touch/wheel/scroll activity for this
 *     long. Any activity resets it and renews the rolling token.
 *  2. Hard cap — the absolute time since sign-in, after which re-authentication
 *     is required even if the user never stopped working. Renewal never extends
 *     it, so an unattended-but-open tab cannot live forever.
 *
 * Admins get a shorter idle timeout than regular users: same convenience for
 * data entry, less exposure on accounts that manage users, delete reports and
 * edit payments.
 */

/** Idle timeout for a regular user (30 minutes). */
export const SESSION_IDLE_TIMEOUT_MS = 30 * 60 * 1000;
/** Idle timeout for an administrator (15 minutes). */
export const SESSION_ADMIN_IDLE_TIMEOUT_MS = 15 * 60 * 1000;
/** Absolute session lifetime since sign-in (12 hours); renewal never extends it. */
export const SESSION_MAX_LIFETIME_MS = 12 * 60 * 60 * 1000;
/** The "are you still there?" warning leads the idle timeout by two minutes. */
export const SESSION_WARNING_LEAD_MS = 2 * 60 * 1000;
/** How often an active session may renew its rolling token. */
export const SESSION_REFRESH_THROTTLE_MS = 10 * 1000;

export const SESSION_STARTED_AT_STORAGE_KEY = "hrdb-session-started-at";
export const SESSION_ACTIVITY_STORAGE_KEY = "hrdb-session-last-activity";
export const SESSION_RENEWAL_STORAGE_KEY = "hrdb-session-last-renewal";

export type SessionIdlePhase = "active" | "warning" | "expired";

/** Idle timeout for a session, by role. Anything that is not "ADMIN" is a regular user. */
export function getSessionIdleTimeoutMs(role?: string | null): number {
  return role === "ADMIN" ? SESSION_ADMIN_IDLE_TIMEOUT_MS : SESSION_IDLE_TIMEOUT_MS;
}

/** Token lifetime in seconds for a role. It must outlive the idle window. */
export function getSessionTokenLifetimeSeconds(role?: string | null): number {
  return Math.round(getSessionIdleTimeoutMs(role) / 1000);
}

/** "30 minutes" / "15 minutes" — for user-facing copy. */
export function formatSessionIdleTimeout(role?: string | null): string {
  return `${Math.round(getSessionIdleTimeoutMs(role) / 60_000)} minutes`;
}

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

/**
 * Where the current session began, shared across tabs so the hard cap cannot be
 * reset by opening a new tab. Returns `now` (and records it) when no start time
 * is known yet.
 */
export function readSessionStartedAt(now: number = Date.now()): number {
  let startedAt = 0;
  try {
    startedAt = Number(window.localStorage.getItem(SESSION_STARTED_AT_STORAGE_KEY));
  } catch (error) {
    console.error("Unable to read the session start time:", error);
  }
  if (Number.isFinite(startedAt) && startedAt > 0 && startedAt <= now) return startedAt;
  try {
    window.localStorage.setItem(SESSION_STARTED_AT_STORAGE_KEY, String(now));
  } catch (error) {
    console.error("Unable to record the session start time:", error);
  }
  return now;
}

/** Forgets the current session start so the next sign-in gets a fresh hard cap. */
export function clearSessionStartedAt(): void {
  try {
    window.localStorage.removeItem(SESSION_STARTED_AT_STORAGE_KEY);
  } catch (error) {
    console.error("Unable to clear the session start time:", error);
  }
}

/**
 * Phase of a session at `now`. The hard cap takes precedence: once the absolute
 * lifetime is spent the session expires even when the user is still active.
 *
 * `role` selects the idle timeout; omit it (or pass a non-admin role) for the
 * regular-user window.
 */
export function getSessionIdlePhase(
  lastActivityAt: number,
  now: number,
  options: { role?: string | null; startedAt?: number } = {},
): SessionIdlePhase {
  const { role, startedAt } = options;
  if (typeof startedAt === "number" && startedAt > 0 && now - startedAt >= SESSION_MAX_LIFETIME_MS) {
    return "expired";
  }
  const idleDuration = Math.max(0, now - lastActivityAt);
  const idleTimeout = getSessionIdleTimeoutMs(role);
  if (idleDuration >= idleTimeout) return "expired";
  if (idleDuration >= idleTimeout - SESSION_WARNING_LEAD_MS) return "warning";
  return "active";
}
