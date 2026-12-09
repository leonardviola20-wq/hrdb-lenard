"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRightIcon } from "@heroicons/react/24/outline";

import { PAYMENTS_HOME_HREF, paymentsAgencyLabel, paymentsEmployersHref, type PaymentsAgency } from "@/lib/payments";

/** Shared Payments page header: breadcrumb, title/subtitle, employer context, and actions. */
export function PaymentsAgencyHeader({
  agency,
  title,
  subtitle,
  employerName,
  employerAddress,
  employerNumber,
  breadcrumbTail,
  returnEmployerId,
  actions,
}: {
  agency: PaymentsAgency;
  title: string;
  subtitle: string;
  employerName?: string | null;
  /** Employer address; when provided (or explicitly empty) the identity stacks Name → Address → Number. */
  employerAddress?: string | null;
  employerNumber?: string | null;
  /** Optional third breadcrumb segment, e.g. the active Contribution/Loan view. */
  breadcrumbTail?: string;
  /** Employer carried back to `/payments?employerId=…`; once set, the breadcrumb reads `Payments > Employer > <agency> > …`. */
  returnEmployerId?: string;
  actions?: ReactNode;
}) {
  const stackedIdentity = employerAddress !== undefined;
  return (
    <header className="payments-header page-header-surface shrink-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">

          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-600">
              {returnEmployerId ? (
                <>
                  <Link
                    href={PAYMENTS_HOME_HREF}
                    className="rounded text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    Payments
                  </Link>
                  <ChevronRightIcon aria-hidden="true" className="h-3 w-3" />
                  <Link
                    href={paymentsEmployersHref(returnEmployerId)}
                    className="rounded text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    Employer
                  </Link>
                  <ChevronRightIcon aria-hidden="true" className="h-3 w-3" />
                  <span className="text-slate-700">{paymentsAgencyLabel(agency)}</span>
                </>
              ) : (
                <>
                  <Link
                    href={PAYMENTS_HOME_HREF}
                    className="rounded text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    Payments
                  </Link>
                  <ChevronRightIcon aria-hidden="true" className="h-3 w-3" />
                  <span className="text-slate-700">{paymentsAgencyLabel(agency)}</span>
                </>
              )}
              {breadcrumbTail && (
                <>
                  <ChevronRightIcon aria-hidden="true" className="h-3 w-3" />
                  <span aria-current="page" className="text-slate-900">{breadcrumbTail}</span>
                </>
              )}
            </nav>
            <h1 className="benefit-report-title mt-1">{title}</h1>
            <p className="mt-1 text-xs text-slate-700">{subtitle}</p>
            {employerName && (
              stackedIdentity ? (
                <div className="mt-3 space-y-0.5 border-t border-slate-200 pt-3 text-sm">
                  <p className="font-semibold text-slate-900">{employerName}</p>
                  <p className="text-xs text-slate-700">{employerAddress || "—"}</p>
                  <p className="font-mono text-xs text-slate-700">{employerNumber || "—"}</p>
                </div>
              ) : (
                <p className="mt-3 flex flex-wrap items-baseline gap-x-2 border-t border-slate-200 pt-3 text-sm">
                  <span className="font-semibold text-slate-900">{employerName}</span>
                  <span className="font-mono text-xs text-slate-700">{employerNumber || "—"}</span>
                </p>
              )
            )}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
