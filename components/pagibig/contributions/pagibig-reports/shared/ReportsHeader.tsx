"use client";

import { ArrowPathIcon, PlusIcon } from "@heroicons/react/24/outline";
import { useRef, useState } from "react";
import { PaymentsAgencyHeader } from "@/components/payments/shared/PaymentsAgencyHeader";
import { PaymentsEmployerTabs, type PaymentsTab } from "@/components/payments/shared/PaymentsEmployerTabs";

import { inputClass } from '@/components/pagibig/contributions/pagibig-reports/shared/constants';
import { useDismissableMenu } from '@/components/pagibig/contributions/pagibig-reports/shared/useDismissableMenu';
import type { DraftsMenuProps } from '@/components/pagibig/contributions/pagibig-reports/shared/DraftsMenu';
import { DraftsMenu } from '@/components/pagibig/contributions/pagibig-reports/shared/DraftsMenu';
import type { ReportEmployer } from '@/components/pagibig/contributions/pagibig-reports/shared/types';
import { pagibigPaymentsHref } from "@/lib/payments";

export type PagIbigReportsHeaderProps = {
  selectedEmployerId: string;
  paymentsView: boolean;
  reportEmployer: ReportEmployer | null;
  refreshing: boolean;
  onRefresh: () => void;
  search: string;
  onSearchChange: (value: string) => void;
  years: Array<string | number>;
  yearFilter: string;
  onYearFilterChange: (value: string) => void;
  paymentStatusFilter: "ALL" | "PAID" | "UNPAID";
  onPaymentStatusFilterChange: (value: "ALL" | "PAID" | "UNPAID") => void;
  reportView: "PIF" | "MANUAL";
  onReportViewChange: (value: "PIF" | "MANUAL") => void;
  onOpenManualReportForm: () => void;
  onOpenPifReportForm: () => void;
  drafts?: DraftsMenuProps;
  /** Extra space under the tab rail, used when the card below brings its own top padding. */
  tabRailSpacing?: "default" | "tight";
};

const iconButtonClass =
  "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";
const menuItemClass =
  "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50";

/** Header + employer filter + toolbar shared by both the payments and members views. */
export function PagIbigReportsHeader(props: PagIbigReportsHeaderProps) {
  const {
    selectedEmployerId, paymentsView, reportEmployer, refreshing, onRefresh,
    search, onSearchChange, years, yearFilter, onYearFilterChange,
    paymentStatusFilter, onPaymentStatusFilterChange,
    reportView, onReportViewChange,
    onOpenManualReportForm, onOpenPifReportForm,
    drafts,
    tabRailSpacing = "default",

  } = props;

  const newReportMenuRef = useRef<HTMLDivElement | null>(null);
  const [newReportMenuOpen, setNewReportMenuOpen] = useState(false);
  useDismissableMenu(newReportMenuRef, newReportMenuOpen, () => setNewReportMenuOpen(false));

  const employerContextMatches = reportEmployer?.id === Number(selectedEmployerId);
  const employerName = employerContextMatches ? reportEmployer.name : null;
  const employerNumber = employerContextMatches ? reportEmployer.pagibigNumber : null;
  // Always pass the address (even when null) so the identity stacks Name → Number → Address.
  const employerAddress = employerContextMatches ? reportEmployer.address ?? null : null;
  const tabs: PaymentsTab[] = [
    { key: "payments", label: "Payments", href: pagibigPaymentsHref(selectedEmployerId, "payments") },
    { key: "members", label: "Employee List", href: pagibigPaymentsHref(selectedEmployerId, "members") },
  ];

  return (
    <>
      <PaymentsAgencyHeader
        agency="pagibig"
        title={paymentsView ? "Pag-IBIG Payments" : "Pag-IBIG Employee List"}
        subtitle={paymentsView
          ? "Payment details for the selected employer."
          : "Employee Pag-IBIG accounts for the selected employer."}
        employerName={employerName}
        employerAddress={employerAddress}
        employerNumber={employerNumber}
        identityOrder="number-address"
        returnEmployerId={selectedEmployerId}
        breadcrumbTail={paymentsView ? "Payments" : "Employee List"}
        actions={
          <button type="button" onClick={onRefresh} disabled={refreshing} aria-label="Refresh Pag-IBIG records" title="Refresh" className={iconButtonClass}>
            <ArrowPathIcon aria-hidden="true" className={`h-5 w-5 ${refreshing ? "animate-spin" : ""}`} />
          </button>
        }
      />

      <PaymentsEmployerTabs
        agency="pagibig"
        selectedEmployerId={selectedEmployerId}
        tabs={tabs}
        activeTab={paymentsView ? "payments" : "members"}
        tabLabel="Pag-IBIG view"
        variant="underline"
        className={tabRailSpacing === "tight" ? "payments-tabs-underline-tight" : undefined}
      />

      {/* Only the Payments view owns a toolbar here; an empty wrapper would still
          consume the page's gap-3 and push the Employee List content down 12px. */}
      {selectedEmployerId && paymentsView && (
        <section className="relative z-20 shrink-0">
          <div className="benefit-report-toolbar min-w-0">
            <div ref={newReportMenuOpen ? newReportMenuRef : null} className="relative">
              <button type="button" onClick={() => setNewReportMenuOpen((open) => !open)} aria-haspopup="menu" aria-expanded={newReportMenuOpen} className="benefit-report-primary whitespace-nowrap"><PlusIcon className="h-4 w-4" />New</button>
              {newReportMenuOpen && (
                <div role="menu" className="absolute left-0 z-20 mt-2 min-w-[9rem] rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
                  <button type="button" role="menuitem" onClick={() => { setNewReportMenuOpen(false); onOpenManualReportForm(); }} className={menuItemClass}><PlusIcon className="h-4 w-4" />Manual</button>
                  <button type="button" role="menuitem" onClick={() => { setNewReportMenuOpen(false); onOpenPifReportForm(); }} className={menuItemClass}><PlusIcon className="h-4 w-4" />PIF</button>
                </div>
              )}
            </div>
            <div className="inline-flex rounded-lg border border-slate-300 bg-white p-1" role="tablist" aria-label="Pag-IBIG payment view">
              <button type="button" role="tab" aria-selected={reportView === "PIF"} onClick={() => onReportViewChange("PIF")} className={`rounded-md px-3 py-1.5 text-sm font-semibold transition ${reportView === "PIF" ? "bg-violet-700 text-white shadow-sm" : "text-slate-700 hover:bg-slate-100"}`}>PIF</button>
              <button type="button" role="tab" aria-selected={reportView === "MANUAL"} onClick={() => onReportViewChange("MANUAL")} className={`rounded-md px-3 py-1.5 text-sm font-semibold transition ${reportView === "MANUAL" ? "bg-violet-700 text-white shadow-sm" : "text-slate-700 hover:bg-slate-100"}`}>Manual</button>
            </div>
            <input id="pagibig-search" aria-label="Search Pag-IBIG records" value={search} onChange={(event) => onSearchChange(event.target.value)} placeholder="Search period or employee" className={`${inputClass} min-w-[14rem] flex-[2_1_16rem]`} />
            <select id="pagibig-year" aria-label="Filter reports by year" value={yearFilter} onChange={(event) => onYearFilterChange(event.target.value)} className={`${inputClass} flex-[0_0_8rem]`}>
              <option value="">All years</option>{years.map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
            <select id="pagibig-payment-status" aria-label="Filter reports by payment status" value={paymentStatusFilter} onChange={(event) => {
              const value = event.target.value;
              if (value === "ALL" || value === "PAID" || value === "UNPAID") onPaymentStatusFilterChange(value);
            }} className={`${inputClass} flex-[0_0_8rem]`}>
              <option value="ALL">All statuses</option><option value="UNPAID">Unpaid</option><option value="PAID">Paid</option>
            </select>
            {drafts && <DraftsMenu {...drafts} />}
          </div>
        </section>
      )}
    </>
  );
}
