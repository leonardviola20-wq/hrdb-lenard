"use client";

import Link from "next/link";
import { useState } from "react";
import { ExclamationTriangleIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { clearPasswordBreachNotice } from "@/lib/passwordBreachNotice";

/**
 * Persistent (not auto-dismissed) prompt shown after a sign-in whose password
 * appears in a breach list. It survives a reload because the trigger is the
 * HttpOnly cookie reported as `passwordBreachRecommended` by `/api/me`; the
 * sessionStorage flag written by the login page just makes the UI react at once.
 */
export function PasswordBreachNotice({ recommended }: { recommended: boolean }) {
  const [dismissed, setDismissed] = useState(false);

  if (!recommended || dismissed) return null;

  const dismiss = () => {
    setDismissed(true);
    clearPasswordBreachNotice();
    void fetch("/api/breach-notice", { method: "POST" }).catch(() => undefined);
  };

  return (
    <section
      role="alert"
      aria-labelledby="password-breach-notice-title"
      className="mx-2 mt-2 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 sm:mx-4"
    >
      <ExclamationTriangleIcon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
      <div className="min-w-0 flex-1">
        <p id="password-breach-notice-title" className="font-semibold">Change your password</p>
        <p className="mt-0.5 text-rose-800">
          The password you signed in with appears in known data-breach lists. Choose a different password in Settings.
        </p>
        <Link
          href="/settings"
          onClick={dismiss}
          className="mt-2 inline-flex rounded-md bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
        >
          Open Settings → Password
        </Link>
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss password notice"
        title="Dismiss"
        className="shrink-0 rounded-full p-1.5 text-rose-700 hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
      >
        <XMarkIcon aria-hidden="true" className="h-4 w-4" />
      </button>
    </section>
  );
}
