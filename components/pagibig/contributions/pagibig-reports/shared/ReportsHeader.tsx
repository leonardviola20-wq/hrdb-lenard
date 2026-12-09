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
  memberStatusFilter: "ALL" | "ACTIVE" | "INACTIVE";
  onMemberStatusFilterChange: (value: "ALL" | "ACTIVE" | "INACTIVE") => void;
  reportView: "PIF" | "MANUAL";
  onReportViewChange: (value: "PIF" | "MANUAL") => void;
  onOpenManualReportForm: () => void;
  onOpenPifReportForm: () => void;
  onOpenAddAccount: () => void;
  drafts?: DraftsMenuProps;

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
    memberStatusFilter, onMemberStatusFilterChange,
    reportView, onReportViewChange,
    onOpenManualReportForm, onOpenPifReportForm, onOpenAddAccount,
    drafts,

  } = props;

  const newReportMenuRef = useRef<HTMLDivElement | null>(null);
  const [newReportMenuOpen, setNewReportMenuOpen] = useState(false);
  useDismissableMenu(newReportMenuRef, newReportMenuOpen, () => setNewReportMenuOpen(false));

  const employerContextMatches = reportEmployer?.id === Number(selectedEmployerId);
  const employerName = employerContextMatches ? reportEmployer.name : null;
  const employerNumber = employerContextMatches ? reportEmployer.pagibigNumber : null;
  const tabs: PaymentsTab[] = [
    { key: "payments", label: "Payments", href: pagibigPaymentsHref(selectedEmployerId, "payments") },
    { key: "members", label: "Employee List", href: pagibigPaymentsHref(selectedEmployerId, "members") },
  ];

  return (
    <>
      <PaymentsAgencyHeader
        agency="pagibig"
        title={paymentsView ? "Pag-IBIG Payments" : "Pag-IBIG Employee List"}
        subtitle="Manage Pag-IBIG member accounts, savings, loans, and payments."
        employerName={employerName}
        employerNumber={employerNumber}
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
      />

      <section className="relative z-20 shrink-0">
        <div className="benefit-report-toolbar min-w-0">
          {selectedEmployerId && (paymentsView ? (
            <>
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
            </>
          ) : (
            <button type="button" onClick={onOpenAddAccount} className="benefit-report-primary whitespace-nowrap"><PlusIcon className="h-4 w-4" />Add</button>
          ))}
          <input id="pagibig-search" aria-label="Search Pag-IBIG records" value={search} onChange={(event) => onSearchChange(event.target.value)} placeholder={paymentsView ? "Search period or employee" : "Search employee, code, or MID"} className={`${inputClass} min-w-[14rem] flex-[2_1_16rem]`} />
          {paymentsView ? (
            <>
              <select id="pagibig-year" aria-label="Filter reports by year" value={yearFilter} onChange={(event) => onYearFilterChange(event.target.value)} className={`${inputClass} flex-[0_0_8rem]`}>
                <option value="">All years</option>{years.map((year) => <option key={year} value={year}>{year}</option>)}
              </select>
              <select id="pagibig-payment-status" aria-label="Filter reports by payment status" value={paymentStatusFilter} onChange={(event) => {
                const value = event.target.value;
                if (value === "ALL" || value === "PAID" || value === "UNPAID") onPaymentStatusFilterChange(value);
              }} className={`${inputClass} flex-[0_0_8rem]`}>
                <option value="ALL">All statuses</option><option value="UNPAID">Unpaid</option><option value="PAID">Paid</option>
              </select>
            </>
          ) : (
            <select id="pagibig-member-status" aria-label="Filter employee accounts by status" value={memberStatusFilter} onChange={(event) => {
              const status = event.target.value;
              if (status === "ALL" || status === "ACTIVE" || status === "INACTIVE") onMemberStatusFilterChange(status);
            }} className={`${inputClass} flex-[0_0_10rem]`}>
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          )}
          {selectedEmployerId && paymentsView && drafts && <DraftsMenu {...drafts} />}
        </div>
      </section>
    </>
  );
}
