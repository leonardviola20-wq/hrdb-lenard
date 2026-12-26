"use client";

import { useState } from "react";
import { ArrowPathIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import PageHeader from "@/components/ui/PageHeader";
import { SALES_ENTRY_ANALYTICS_METRICS, type SalesEntryAnalyticsMetricKey } from "@/lib/salesEntryAnalytics";
import { SalesEntryAnalytics } from "./_components/SalesEntryAnalytics";
import { SalesEntryBranchFilter } from "./_components/SalesEntryBranchFilter";
import { SalesEntryBranchHeader } from "./_components/SalesEntryBranchHeader";
import { SalesEntryCardTypeManager } from "./_components/SalesEntryCardTypeManager";
import { SalesEntryDialog } from "./_components/SalesEntryDialog";
import { SalesEntryMobileFilters } from "./_components/SalesEntryMobileFilters";
import { SalesEntryList } from "./_components/SalesEntryList";
import { SalesEntryViewDialog } from "./_components/SalesEntryViewDialog";
import { useSalesEntryData } from "./_hooks/useSalesEntryData";
import type { SalesEntryRecord } from "./_hooks/useSalesEntryData";

const controlClass = "h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900";

export default function SalesEntryPage() {
  const sales = useSalesEntryData();
  const [formOpen, setFormOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<SalesEntryRecord | null>(null);
  const [viewingEntryId, setViewingEntryId] = useState<number | null>(null);
  const [viewingEntrySnapshot, setViewingEntrySnapshot] = useState<SalesEntryRecord | null>(null);
  const [analyticsMetric, setAnalyticsMetric] = useState<SalesEntryAnalyticsMetricKey>("grossSales");
  const [analyticsBranchKeys, setAnalyticsBranchKeys] = useState<string[] | null>(null);
  const activeAnalyticsBranchKeys = analyticsBranchKeys ?? sales.branches.map((branch) => branch.key);
  const yearOptions = Array.from(new Set([
    String(new Date().getFullYear()),
    sales.entryYearFilter,
    ...sales.allEntries.map((entry) => entry.date.slice(0, 4)),
  ])).filter(Boolean).sort((first, second) => Number(second) - Number(first));
  const monthOptions = [
    ["01", "January"], ["02", "February"], ["03", "March"], ["04", "April"],
    ["05", "May"], ["06", "June"], ["07", "July"], ["08", "August"],
    ["09", "September"], ["10", "October"], ["11", "November"], ["12", "December"],
  ];
  const entryDateMonth = `${sales.entryYearFilter || sales.month.slice(0, 4)}-${sales.entryMonthFilter || sales.month.slice(5, 7)}`;
  const entryDateMonthDates = sales.allEntries
    .filter((entry) => entry.date.startsWith(`${entryDateMonth}-`))
    .map((entry) => entry.date);

  function closeForm() {
    setFormOpen(false);
    setEditingEntry(null);
  }

  const viewingEntry = viewingEntryId === null
    ? null
    : sales.allEntries.find((entry) => entry.id === viewingEntryId) ?? viewingEntrySnapshot;

  return (
    <main className="flex min-h-0 w-full flex-1 flex-col bg-slate-50 p-3 sm:p-5">
      {!sales.selectedBranch ? (
        <>
          <PageHeader title="Sales Entry" subtitle="Record branch sales, collections, discounts, and daily totals." />
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2">
              <select
                id="sales-entry-branch"
                aria-label="Branch"
                value={sales.branchKey}
                disabled={!sales.branchesLoaded || !sales.branches.length}
                onChange={(event) => sales.setBranchKey(event.target.value)}
                className={`${controlClass} min-w-0 flex-1 sm:flex-none sm:min-w-56`}
              >
                <option value="">Select a branch</option>
                {sales.branches.map((branch) => (
                  <option key={branch.key} value={branch.key}>{branch.name}</option>
                ))}
              </select>
              <button
                type="button"
                disabled={!sales.branchKey || !sales.branchesLoaded}
                onClick={sales.confirmBranch}
                className="h-10 rounded-lg bg-[#172554] px-5 text-sm font-semibold text-white hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                OK
              </button>
            </div>
            <div className="flex w-full flex-wrap items-center gap-2 sm:ml-auto sm:w-auto sm:flex-nowrap">
              <SalesEntryBranchFilter
                branches={sales.branches}
                selectedBranchKeys={activeAnalyticsBranchKeys}
                onChange={setAnalyticsBranchKeys}
              />
              <input
                type="date"
                aria-label="Analytics start date"
                value={sales.analyticsDateFrom}
                max={sales.analyticsDateTo}
                onChange={(event) => sales.setAnalyticsDateFrom(event.target.value)}
                className={controlClass}
              />
              <input
                type="date"
                aria-label="Analytics end date"
                value={sales.analyticsDateTo}
                min={sales.analyticsDateFrom}
                onChange={(event) => sales.setAnalyticsDateTo(event.target.value)}
                className={controlClass}
              />
              <select
                aria-label="Filter type"
                value={analyticsMetric}
                onChange={(event) => setAnalyticsMetric(event.target.value as SalesEntryAnalyticsMetricKey)}
                className={controlClass}
              >
                {SALES_ENTRY_ANALYTICS_METRICS.map((option) => (
                  <option key={option.key} value={option.key}>{option.label}</option>
                ))}
              </select>
            </div>
          </div>
          {sales.loading && !sales.branchesLoaded && <p role="status" className="mb-4 text-sm text-slate-700">Loading branches...</p>}
          {sales.loading && sales.branchesLoaded && (
            <div role="status" aria-live="polite" className="benefit-report-notice fixed inset-x-4 bottom-5 z-[100] mx-auto max-w-sm border border-blue-200 bg-white font-medium text-slate-900 shadow-xl">
              <ArrowPathIcon aria-hidden="true" className="h-4 w-4 shrink-0 animate-spin text-blue-800" />
              <span>Updating analytics...</span>
            </div>
          )}
          {sales.error && <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-800">{sales.error}</p>}
          {!sales.branches.length && !sales.loading && !sales.error && (
            <p role="status" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-slate-900">
              No Grab branches are linked to an Employer record. Add matching branch information before entering sales.
            </p>
          )}
          <SalesEntryAnalytics
            branches={sales.branches}
            entries={sales.analyticsEntries}
            dateFrom={sales.analyticsChartDateFrom}
            dateTo={sales.analyticsChartDateTo}
            loading={sales.analyticsLoading}
            metric={analyticsMetric}
            activeBranchKeys={activeAnalyticsBranchKeys}
          />
        </>
      ) : (
        <>
          <nav aria-label="Breadcrumb" className="mb-4 text-sm">
            <ol className="flex items-center gap-2">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    closeForm();
                    setViewingEntryId(null);
                    setViewingEntrySnapshot(null);
                    sales.changeBranch();
                  }}
                  className="font-semibold text-blue-800 hover:underline"
                >
                  Sales Entry
                </button>
              </li>
              <li aria-hidden="true"><ChevronRightIcon className="h-4 w-4 text-slate-700" /></li>
              <li aria-current="page" className="font-semibold text-slate-900">{sales.selectedBranch.name}</li>
            </ol>
          </nav>
          <SalesEntryBranchHeader branch={sales.selectedBranch} headingLevel="h1" hideAddressOnMobile />
          <div className="mb-4 grid grid-cols-[auto_auto_1fr_auto] items-center gap-2 sm:flex sm:flex-wrap sm:items-end">
            <button
              type="button"
              onClick={() => { setEditingEntry(null); setFormOpen(true); }}
              className="h-10 rounded-lg bg-[#172554] px-4 text-sm font-semibold text-white hover:bg-blue-900"
            >
              New Entry
            </button>
            <SalesEntryMobileFilters>
              <select
                aria-label="Month"
                value={sales.entryMonthFilter}
                onChange={(event) => sales.setEntryMonthFilter(event.target.value)}
                className={controlClass}
              >
                <option value="">All months</option>
                {monthOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <select
                aria-label="Year"
                value={sales.entryYearFilter}
                onChange={(event) => sales.setEntryYearFilter(event.target.value)}
                className={controlClass}
              >
                <option value="">All years</option>
                {yearOptions.map((year) => <option key={year} value={year}>{year}</option>)}
              </select>
            </SalesEntryMobileFilters>
            <div className="col-start-4 row-start-1 ml-auto flex items-center gap-2 sm:col-auto sm:row-auto">
              <SalesEntryCardTypeManager
                cardTypes={sales.cardTypes}
                onCreateCardType={sales.createCardType}
                onDeleteCardType={sales.canDeleteCardTypes ? sales.deleteCardType : undefined}
              />
            </div>
          </div>
          {sales.error && <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-800">{sales.error}</p>}
          <SalesEntryList
            entries={sales.entries}
            loading={sales.loading}
            onEdit={(entry) => {
              setViewingEntryId(entry.id);
              setViewingEntrySnapshot(entry);
            }}
          />
        </>
      )}
      {viewingEntry && sales.selectedBranch && (
        <SalesEntryViewDialog
          key={viewingEntry.id}
          entry={viewingEntry}
          branch={sales.selectedBranch}
          cardTypes={sales.cardTypes}
          existingEntryDates={sales.allEntries.map((entry) => entry.date)}
          month={sales.month}
          onClose={() => { setViewingEntryId(null); setViewingEntrySnapshot(null); }}
          onSave={(input, id) => sales.saveEntry(input, id)}
          onDelete={(id) => sales.deleteEntry(id)}
          onCreateCardType={sales.createCardType}
        />
      )}
      {formOpen && sales.selectedBranch && (
        <SalesEntryDialog
          month={entryDateMonth}
          branch={sales.selectedBranch}
          cardTypes={sales.cardTypes}
          initialEntry={editingEntry}
          existingEntryDates={entryDateMonthDates}
          onClose={closeForm}
          onSave={(input) => sales.saveEntry(input, editingEntry?.id)}
          onDelete={(id) => sales.deleteEntry(id)}
          onCreateCardType={sales.createCardType}
        />
      )}
    </main>
  );
}
