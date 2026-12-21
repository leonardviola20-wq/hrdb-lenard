"use client";

import Link from "next/link";
import type { PaymentsAgency } from "@/lib/payments";


export type PaymentsTab = { key: string; label: string; href: string };

/** Unboxed agency view tabs; employer selection belongs to the Payments dashboard. */
export function PaymentsEmployerTabs({
  agency,
  selectedEmployerId,
  tabs = [],
  activeTab,
  tabLabel = "Payment type",
  variant = "pill",
  className = "",
}: {
  agency: PaymentsAgency;
  selectedEmployerId: string;
  tabs?: PaymentsTab[];
  activeTab?: string;
  tabLabel?: string;
  /** `pill` (default, gray track) or `underline` (hairline with an underlined active tab). */
  variant?: "pill" | "underline";
  /** Extra classes on the tab rail (e.g. spacing tweaks per page). */
  className?: string;
}) {
  const underline = variant === "underline";
  return (
    <section aria-label={`${agency} payment type`} className="shrink-0">
      {tabs.length > 0 && (
        <div role="tablist" aria-label={tabLabel} className={`${underline ? "payments-tabs-underline" : "payments-tabs"} ${className}`.trim()}>
          {tabs.map((tab) => {
            const active = tab.key === activeTab;
            return (
              <Link
                key={tab.key}
                href={tab.href}
                role="tab"
                aria-selected={active}
                className={`${underline ? "payments-tab-underline" : "payments-tab"} ${active ? (underline ? "payments-tab-underline-active" : "payments-tab-active") : ""} ${selectedEmployerId ? "" : "pointer-events-none opacity-50"}`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
