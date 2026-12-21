/**
 * The post-sign-in "change your password" flag. Written by `/api/login` as an
 * HttpOnly cookie so the client cannot forge it, read by `GET /api/me` as
 * `passwordBreachRecommended`, and cleared by `/api/breach-notice` (dismissed),
 * `/api/logout`, or the next successful sign-in with a clean password.
 */
export const PASSWORD_BREACH_COOKIE_NAME = "breachNotice";

const PASSWORD_BREACH_COOKIE_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

export function passwordBreachCookieOptions(maxAgeSeconds = PASSWORD_BREACH_COOKIE_MAX_AGE_SECONDS): {
  httpOnly: true;
  sameSite: "lax";
  secure: boolean;
  path: string;
  maxAge: number;
} {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}
