/**
 * One-shot "change your password" flag set by `/login` when the signed-in
 * password appears in a breach list, then read (and cleared) by the AppShell
 * notice. It lives in `sessionStorage` — tab-scoped like the SSS create intent —
 * so it survives the redirect to the Dashboard and disappears on logout.
 *
 * It is only a UI hint; the authoritative state is the `breachNotice` httpOnly
 * cookie written by `/api/login`, which `GET /api/me` reports as
 * `passwordBreachRecommended` and `/api/breach-notice` clears.
 */
export const PASSWORD_BREACH_NOTICE_KEY = "hrdb:password-breach-notice";

export function setPasswordBreachNotice(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(PASSWORD_BREACH_NOTICE_KEY, "1");
  } catch {
    // Private mode / storage disabled: the Settings link still works without it.
  }
}

export function clearPasswordBreachNotice(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(PASSWORD_BREACH_NOTICE_KEY);
  } catch {
    // Nothing to clear.
  }
}
