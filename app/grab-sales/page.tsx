"use client";

import { XMarkIcon } from "@heroicons/react/24/outline";
import { useCallback, useEffect, useState } from "react";
import { useGrabSales } from "@/components/grab-sales/_hooks/useGrabSales";
import { useGrabSalesPrint } from "@/components/grab-sales/_hooks/useGrabSalesPrint";
import { GrabSalesComparison } from "@/components/grab-sales/GrabSalesComparison";
import { GrabSalesEntryForm } from "@/components/grab-sales/GrabSalesEntryForm";
import { GrabSalesList } from "@/components/grab-sales/GrabSalesList";
import { GrabSalesPrintReport } from "@/components/grab-sales/GrabSalesPrintReport";
import { GrabSalesToolbar } from "@/components/grab-sales/GrabSalesToolbar";
import type { GrabSalesComparisonView } from "@/components/grab-sales/_hooks/useGrabSalesComparison";
import PurchasingPageHeader from "@/components/purchasing/PurchasingPageHeader";
import { getGrabSaleRefreshFilters, resolveGrabSalePrintAddress, type GrabSaleEntry } from "@/lib/grab-sales";

type GrabSalesView = "entries" | "compare";

function pageLastDay(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(new Date(year, month, 0).getDate()).padStart(2, "0")}`;
}

/** Comparison defaults follow the entries filters: the selected branch vs Shangri-la, over the selected month. */
function defaultComparisonView(branch: string, month: number | null, year: number): GrabSalesComparisonView {
  const others = ["Greenhills", "Shangri-la", "Arya 2", "Magnolia", "Yasuo"].filter(
    (candidate) => candidate !== branch,
  );
  const period = month === null
    ? { start: `${year}-01-01`, end: `${year}-12-31` }
    : { start: `${year}-${String(month).padStart(2, "0")}-01`, end: pageLastDay(year, month) };
  return { branchA: branch || others[0], branchB: others[0], period };
}

export default function GrabSalesPage() {
  const [month, setMonth] = useState<number | null>(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [branch, setBranch] = useState("Shangri-la");
  const [employerId, setEmployerId] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState<GrabSaleEntry | null>(null);
  const [view, setView] = useState<GrabSalesView>("entries");
  const [comparisonView, setComparisonView] = useState<GrabSalesComparisonView>(() =>
    defaultComparisonView("Shangri-la", new Date().getMonth() + 1, new Date().getFullYear()),
  );

  const {
    entries,
    employers,
    totals,
    loading,
    error,
    fetchEntries,
    createEntry,
    updateEntry,
    deleteEntry,
    setError,
  } = useGrabSales();

  useEffect(() => {
    void fetchEntries({ month, year, branch, employerId });
  }, [fetchEntries, month, year, branch, employerId]);

  const handleSave = useCallback(
    async (input: import("@/lib/grab-sales").GrabSaleEntryInput) => {
      const result = editingEntry?.id
        ? await updateEntry(editingEntry.id, { ...input, employerId: input.employerId ?? null })
        : await createEntry({ ...input, employerId: input.employerId ?? null });
      if (result.ok) {
        const filters = getGrabSaleRefreshFilters(input);
        const nextEmployerId = input.employerId ? String(input.employerId) : "";

        setMonth(filters.month);
        setYear(filters.year);
        setBranch(filters.branch);
        setEmployerId(nextEmployerId);
        // Always explicitly refresh with the saved entry's scope so the list card
        // auto-updates even when the selected filters did not change.
        await fetchEntries({ month: filters.month, year: filters.year, branch: filters.branch, employerId: nextEmployerId });
      }
      return result;
    },
    [createEntry, updateEntry, editingEntry, fetchEntries]
  );

  const handleDelete = useCallback(async (entry: GrabSaleEntry) => {
    if (!entry.id || !window.confirm("Delete this sales entry? This action cannot be undone.")) return;
    const result = await deleteEntry(entry.id);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    await fetchEntries({ month, year, branch, employerId });
  }, [deleteEntry, fetchEntries, month, year, branch, employerId, setError]);

  const selectedEmployer = employers.find((employer) => String(employer.id) === employerId);

  const { printData, handlePrint } = useGrabSalesPrint(employers, { resolveGrabSalePrintAddress });

  // Opening the comparison seeds its branches/period from the entries filters
  // once, so the two views start from the same scope but stay independent later.
  const openView = (next: GrabSalesView) => {
    if (next === "compare" && view !== "compare") {
      setComparisonView(defaultComparisonView(branch, month, year));
    }
    setView(next);
  };

  return (
    <main className="min-h-0 w-full flex-1 bg-slate-50 p-4 sm:p-6">
      <div className="w-full">
        <PurchasingPageHeader
          title="Grab Sales"
          subtitle="Record daily sales entries and view earnings by applicable month and branch."
        />

        <div className="mb-4 inline-flex rounded-lg border border-slate-300 bg-white p-0.5 shadow-sm" role="group" aria-label="Grab Sales view">
          {([
            { id: "entries", label: "Daily entries" },
            { id: "compare", label: "Compare branches" },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={view === tab.id}
              onClick={() => openView(tab.id)}
              className={`rounded-md px-4 py-1.5 text-sm font-semibold transition ${view === tab.id ? "bg-[#172554] text-white" : "text-slate-700 hover:bg-slate-100"}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {view === "compare" ? (
          <GrabSalesComparison
            value={comparisonView}
            onChange={setComparisonView}
            year={year}
            onPrint={(snapshot) => void handlePrint(snapshot)}
          />
        ) : (
          <>
        <GrabSalesToolbar
          month={month}
          year={year}
          branch={branch}
          loading={loading}
          onMonthChange={setMonth}
          onYearChange={setYear}
          onBranchChange={setBranch}
          onRefresh={() =>
            void fetchEntries({ month, year, branch, employerId })
          }
          onAddClick={() => { setEditingEntry(null); setShowForm(true); }}
        />

        {showForm && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
            onClick={() => { setShowForm(false); setEditingEntry(null); }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="new-sales-entry-title"
              onClick={(event) => event.stopPropagation()}
              className="my-auto max-h-[calc(100dvh-2rem)] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl"
            >
              <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4">
                <h2 id="new-sales-entry-title" className="text-xl font-bold text-slate-900">
                  {editingEntry ? "Edit sales entry" : "New sales entry"}
                </h2>
                <button
                  type="button"
                  onClick={() => { setShowForm(false); setEditingEntry(null); }}
                  aria-label="Close"
                  className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
                >
                  <XMarkIcon className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <GrabSalesEntryForm
                key={editingEntry?.id ?? "new"}
                onClose={() => { setShowForm(false); setEditingEntry(null); }}
                onSave={handleSave}
                defaultBranch={branch}
                employerId={editingEntry?.employerId ?? (employerId ? Number(employerId) : null)}
                initialEntry={editingEntry ?? undefined}
              />
            </section>
          </div>
        )}

        <GrabSalesList
          entries={entries}
          totals={totals}
          total={entries.length}
          loading={loading}
          error={error}
          employerName={selectedEmployer?.name}
          selectedBranch={branch || null}
          selectedMonth={month}
          selectedYear={year}
          onPrint={(selection) => void handlePrint({
            scope: selection.scope,
            period: selection.period,
            branch,
            employerId,
          })}
          onEdit={(entry) => { setEditingEntry(entry); setShowForm(true); }}
          onDelete={(entry) => void handleDelete(entry)}
        />
          </>
        )}
      </div>
      {printData && <GrabSalesPrintReport data={printData} key="grab-sales-print" />}
    </main>
  );
}
