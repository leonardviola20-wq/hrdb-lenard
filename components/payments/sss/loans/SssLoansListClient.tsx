"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRightIcon } from "@heroicons/react/20/solid";
import { MagnifyingGlassIcon, PlusIcon, PrinterIcon } from "@heroicons/react/24/outline";
import type { LoanEmployee, LoanRow } from "@/app/actions/loans";
import { deleteLegacySssLoan, deleteLoan } from "@/app/actions/loans";
import LoanTable from "@/components/payments/loans/LoanTable";
import ProviderLoansDialogs from "@/components/payments/loans/ProviderLoansDialogs";
import SssLoanDetailsDialog from "@/components/payments/sss/loans/SssLoanDetailsDialog";
import LoanToast from "@/components/payments/loans/LoanToast";
import PageHeader from "@/components/ui/PageHeader";
import SssLoansPrintPreview from "@/components/payments/sss/loans/SssLoansPrintPreview";
import { sortSssLoanRows } from "@/components/payments/sss/loans/sortSssLoanRows";
import {
  paymentsEmployersHref,
  sssPaymentsListHref,
  PAYMENTS_HOME_HREF,
} from "@/lib/payments";
import {
  getSssLoanListHref,
  type SssLoanListReturnContext,
} from "@/lib/sssLoanEmployeeWorkflow";
import { sumLoanReportMonthlyAmounts } from "@/lib/loanReportMonthly";
import {
  getPhilippineCalendarMonthIndex,
  getSssLoanStartDateFromApi,
} from "@/lib/sssLoanBalance";
import { monthNames } from "@/components/payments/sss/reports/shared/format";

type EmployeeSetup =
  | { kind: "ready"; employeeId: number }
  | { kind: "unavailable" }
  | null;

type LoanSortColumn = "employee" | "loanType" | "date";
type LoanSortDirection = "asc" | "desc";
type MonthFilter = number | "ALL";
type YearFilter = number | "ALL";
type StatusFilter = "ALL" | LoanRow["status"];

type Props = {
  loans: LoanRow[];
  employees: LoanEmployee[];
  employers: { id: number; name: string }[];
  employeeSetup: EmployeeSetup;
  returnContext: SssLoanListReturnContext;
  currentMonthIndex?: number;
  initialMonthFilter?: MonthFilter;
  initialYearFilter?: YearFilter;
  initialStatusFilter?: StatusFilter;
};

const employeeSetupError =
  "The employee was not found in the active roster. SSS loans require an active employee with a Biometric Number.";

export default function SssLoansListClient({
  loans,
  employees,
  employers,
  employeeSetup,
  returnContext,
  currentMonthIndex = getPhilippineCalendarMonthIndex(new Date()),
  initialMonthFilter,
  initialYearFilter,
  initialStatusFilter,
}: Props) {
  const router = useRouter();
  const defaultYear = Math.floor(currentMonthIndex / 12);
  const [loanSearch, setLoanSearch] = useState("");
  const [employerFilter, setEmployerFilter] = useState(returnContext.employerId);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(initialStatusFilter ?? "ALL");
  const [monthFilter, setMonthFilter] = useState<MonthFilter>(initialMonthFilter ?? "ALL");
  const [yearFilter, setYearFilter] = useState<YearFilter>(initialYearFilter ?? "ALL");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const mobileFiltersRef = useRef<HTMLDivElement>(null);
  const mobileFiltersButtonRef = useRef<HTMLButtonElement>(null);
  const [loanSort, setLoanSort] = useState<{ column: LoanSortColumn; direction: LoanSortDirection }>({
    column: "employee",
    direction: "asc",
  });
  const [addingEmployeeId, setAddingEmployeeId] = useState<number | undefined>(
    employeeSetup?.kind === "ready" ? employeeSetup.employeeId : undefined,
  );
  const [addingLoan, setAddingLoan] = useState(employeeSetup?.kind === "ready");
  const [editingLoan, setEditingLoan] = useState<LoanRow | null>(null);
  const [viewingLoan, setViewingLoan] = useState<LoanRow | null>(null);
  const [deletingLoan, setDeletingLoan] = useState<LoanRow | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [notice, setNotice] = useState("");
  const [warning, setWarning] = useState(
    employeeSetup?.kind === "unavailable" ? employeeSetupError : "",
  );
  const yearOptions = useMemo(() => {
    const years = new Set<number>([defaultYear]);
    for (const loan of loans) {
      const startDate = getSssLoanStartDateFromApi(loan.loanDate, loan.loanType);
      if (startDate) years.add(startDate.getUTCFullYear());
    }
    if (typeof initialYearFilter === "number") years.add(initialYearFilter);
    return Array.from(years).sort((left, right) => right - left);
  }, [defaultYear, initialYearFilter, loans]);
  const filteredLoans = useMemo(() => {
    const query = loanSearch.trim().toLowerCase();
    return loans.filter((loan) => {
      const startDate = getSssLoanStartDateFromApi(loan.loanDate, loan.loanType);
      if (monthFilter !== "ALL" || yearFilter !== "ALL") {
        if (!startDate) return false;
        const startMonth = startDate.getUTCMonth() + 1;
        const startYear = startDate.getUTCFullYear();
        if (monthFilter !== "ALL" && yearFilter !== "ALL") {
          if (startYear * 12 + startMonth - 1 > yearFilter * 12 + monthFilter - 1) return false;
        } else if (yearFilter !== "ALL" && startYear !== yearFilter) {
          return false;
        } else if (monthFilter !== "ALL" && startMonth > monthFilter) {
          return false;
        }
      }
      if (employerFilter && String(loan.employeeEmployerId) !== employerFilter) return false;
      if (statusFilter !== "ALL" && loan.status !== statusFilter) return false;
      if (!query) return true;
      return [
        loan.employeeName,
        loan.employeeNameMiddleInitial,
        loan.employeeSssNumber,
        loan.loanType,
        loan.loanAccountNumber,
      ].filter((value): value is string => typeof value === "string")
        .some((value) => value.toLowerCase().includes(query));
    });
  }, [employerFilter, loanSearch, loans, monthFilter, statusFilter, yearFilter]);
  const monthlyAmortizationTotal = useMemo(
    () => sumLoanReportMonthlyAmounts(filteredLoans.map((loan) => loan.monthlyAmortization)),
    [filteredLoans],
  );
  const sortedPrintLoans = useMemo(
    () => sortSssLoanRows(filteredLoans, loanSort.column, loanSort.direction, true),
    [filteredLoans, loanSort],
  );
  const employeeCount = useMemo(
    () => new Set(filteredLoans.flatMap((loan) => loan.employeeId === null ? [] : [loan.employeeId])).size,
    [filteredLoans],
  );

  useEffect(() => {
    if (employeeSetup) router.replace(getSssLoanListHref(returnContext), { scroll: false });
  }, [employeeSetup, returnContext, router]);

  useEffect(() => {
    if (!mobileFiltersOpen) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !mobileFiltersRef.current?.contains(event.target)) {
        setMobileFiltersOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMobileFiltersOpen(false);
      mobileFiltersButtonRef.current?.focus();
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileFiltersOpen]);

  const breadcrumbEmployerId = employerFilter || returnContext.employerId;
  const selectedEmployerName = employers.find((employer) => String(employer.id) === employerFilter)?.name;
  const filteredSummary = employerFilter ? selectedEmployerName ?? "selected employer" : "all employers";
  const applicableMonth = monthFilter === "ALL" && yearFilter === "ALL"
    ? "All dates"
    : monthFilter === "ALL"
      ? `All months in ${yearFilter}`
      : yearFilter === "ALL"
        ? `${monthNames[monthFilter - 1]} (all years)`
        : `${monthNames[monthFilter - 1]} ${yearFilter}`;
  const hasActiveFilters = Boolean(
    loanSearch.trim() || employerFilter || statusFilter !== "ALL" || monthFilter !== "ALL" || yearFilter !== "ALL",
  );
  const updateDateFilters = (month: MonthFilter, year: YearFilter) => {
    setMonthFilter(month);
    setYearFilter(year);
    const url = new URL(window.location.href);
    if (employerFilter) url.searchParams.set("employerId", employerFilter);
    else url.searchParams.delete("employerId");
    url.searchParams.set("startMonth", month === "ALL" ? "all" : String(month));
    url.searchParams.set("startYear", year === "ALL" ? "all" : String(year));
    url.searchParams.set("status", statusFilter.toLowerCase());
    router.replace(`${url.pathname}${url.search}${url.hash}`, { scroll: false });
  };
  const updateStatusFilter = (status: StatusFilter) => {
    setStatusFilter(status);
    const url = new URL(window.location.href);
    if (employerFilter) url.searchParams.set("employerId", employerFilter);
    else url.searchParams.delete("employerId");
    url.searchParams.set("startMonth", monthFilter === "ALL" ? "all" : String(monthFilter));
    url.searchParams.set("startYear", yearFilter === "ALL" ? "all" : String(yearFilter));
    url.searchParams.set("status", status.toLowerCase());
    router.replace(`${url.pathname}${url.search}${url.hash}`, { scroll: false });
  };
  const toggleLoanSort = (column: LoanSortColumn) => {
    setLoanSort((current) => ({
      column,
      direction: current.column === column
        ? current.direction === "asc" ? "desc" : "asc"
        : column === "date" ? "desc" : "asc",
    }));
  };

  const requestDelete = (loan: LoanRow) => {
    setViewingLoan(null);
    setDeleteError("");
    setDeletingLoan(loan);
  };

  const handleDelete = async () => {
    if (!deletingLoan) return;
    setDeleteBusy(true);
    setDeleteError("");
    try {
      if (deletingLoan.source === "LEGACY_SSS_LOAN") {
        if (typeof deletingLoan.legacySssLoanId !== "number") {
          throw new Error("The legacy SSS loan record is missing its source id.");
        }
        await deleteLegacySssLoan(deletingLoan.legacySssLoanId);
      } else {
        await deleteLoan(deletingLoan.id);
      }
      setDeletingLoan(null);
      router.refresh();
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Unable to delete the loan.");
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <main id="sss-employee-loans-print-root" className="flex h-[calc(100dvh-8.5rem)] max-h-[calc(100dvh-8.5rem)] min-h-0 w-full flex-1 flex-col overflow-hidden bg-gray-50 p-4 sm:p-6 md:h-[calc(100dvh-8.75rem)] md:max-h-[calc(100dvh-8.75rem)]">
      <nav aria-label="Breadcrumb" className="mb-1 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-600 print:hidden">
        <Link
          href={PAYMENTS_HOME_HREF}
          className="rounded text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          Payments
        </Link>
        <ChevronRightIcon aria-hidden="true" className="h-3.5 w-3.5" />
        <Link
          href={paymentsEmployersHref(breadcrumbEmployerId)}
          className="rounded text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          Employer
        </Link>
        <ChevronRightIcon aria-hidden="true" className="h-3.5 w-3.5" />
        <Link
          href={sssPaymentsListHref(breadcrumbEmployerId, returnContext.kind)}
          className="rounded text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          SSS
        </Link>
        <ChevronRightIcon aria-hidden="true" className="h-3.5 w-3.5" />
        <Link
          href={sssPaymentsListHref(breadcrumbEmployerId, "LOAN")}
          className="rounded text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          Loan
        </Link>
        <ChevronRightIcon aria-hidden="true" className="h-3.5 w-3.5" />
        <span aria-current="page" className="text-slate-900">Loan List</span>
      </nav>
      <PageHeader
        title="SSS Employee Loans"
        subtitle="All employee SSS loan accounts across employers."
      />

      {warning && (
        <p role="alert" className="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-slate-900 print:hidden">
          {warning}
        </p>
      )}
      {notice && <div className="print:hidden"><LoanToast message={notice} onDismiss={() => setNotice("")} /></div>}

      <div className="relative mb-3 flex w-full flex-col gap-2 print:hidden sm:flex-row sm:items-center">
        <div ref={mobileFiltersRef} className="relative flex items-center justify-between gap-2 sm:contents">
          <button
            type="button"
            onClick={() => {
              setAddingEmployeeId(undefined);
              setAddingLoan(true);
            }}
            className="inline-flex h-10 w-fit shrink-0 self-start items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <PlusIcon aria-hidden="true" className="h-4 w-4" />
            New
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            aria-label="Print current SSS loans list"
            title="Print current SSS loans list"
            className="inline-flex h-10 w-fit shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <PrinterIcon aria-hidden="true" className="h-4 w-4" />
            Print
          </button>
          <button
            ref={mobileFiltersButtonRef}
            type="button"
            onClick={() => setMobileFiltersOpen((open) => !open)}
            aria-label={mobileFiltersOpen ? "Hide loan filters" : "Show loan filters"}
            aria-expanded={mobileFiltersOpen}
            aria-controls="sss-loan-filters"
            title={mobileFiltersOpen ? "Hide loan filters" : "Show loan filters"}
            className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 sm:hidden"
          >
            <MagnifyingGlassIcon aria-hidden="true" className="h-5 w-5" />
            {hasActiveFilters && (
              <span aria-hidden="true" className="absolute right-2 top-2 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white" />
            )}
          </button>
          <div
            id="sss-loan-filters"
            role="region"
            aria-label="Loan filters"
            className={`${mobileFiltersOpen ? "grid" : "hidden"} absolute right-0 top-full z-30 mt-2 w-full gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-lg sm:static sm:mt-0 sm:flex sm:min-w-0 sm:flex-1 sm:items-center sm:gap-2 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none`}
          >
            <label htmlFor="sss-loan-search" className="sr-only">Search SSS loans</label>
            <input
              id="sss-loan-search"
              type="search"
              value={loanSearch}
              onChange={(event) => setLoanSearch(event.target.value)}
              placeholder="Search employee, SSS number, loan type, or account number"
              className="h-10 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 sm:flex-1"
            />
            <label htmlFor="sss-loan-employer" className="sr-only">Filter by employer</label>
            <select
              id="sss-loan-employer"
              value={employerFilter}
              onChange={(event) => setEmployerFilter(event.target.value)}
              className="h-10 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 sm:w-52 sm:shrink-0"
            >
              <option value="">All employers</option>
              {employers.map((employer) => (
                <option key={employer.id} value={employer.id}>{employer.name}</option>
              ))}
            </select>
            <label htmlFor="sss-loan-status" className="sr-only">Filter by loan status</label>
            <select
              id="sss-loan-status"
              value={statusFilter}
              onChange={(event) => {
                const value = event.target.value;
                if (value === "ALL" || value === "ACTIVE" || value === "INACTIVE") {
                  updateStatusFilter(value);
                }
              }}
              className="h-10 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 sm:w-40 sm:shrink-0"
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
            <label htmlFor="sss-loan-start-month" className="sr-only">Filter by Month</label>
            <select
              id="sss-loan-start-month"
              value={monthFilter === "ALL" ? "ALL" : String(monthFilter)}
              onChange={(event) => {
                const value = event.target.value === "ALL" ? "ALL" : Number(event.target.value);
                if (value === "ALL" || (Number.isInteger(value) && value >= 1 && value <= 12)) {
                  updateDateFilters(value, yearFilter);
                }
              }}
              className="h-10 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 sm:w-36 sm:shrink-0"
            >
              <option value="ALL">All months</option>
              {monthNames.map((month, index) => (
                <option key={month} value={index + 1}>{month}</option>
              ))}
            </select>
            <label htmlFor="sss-loan-start-year" className="sr-only">Filter by Year</label>
            <select
              id="sss-loan-start-year"
              value={yearFilter === "ALL" ? "ALL" : String(yearFilter)}
              onChange={(event) => {
                const value = event.target.value === "ALL" ? "ALL" : Number(event.target.value);
                if (value === "ALL" || (Number.isInteger(value) && yearOptions.includes(value))) {
                  updateDateFilters(monthFilter, value);
                }
              }}
              className="h-10 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 sm:w-28 sm:shrink-0"
            >
              <option value="ALL">All years</option>
              {yearOptions.map((year) => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <p className="mb-2 text-sm font-medium text-slate-700 print:hidden">
        {hasActiveFilters
          ? `${filteredLoans.length} of ${loans.length} SSS loans · ${filteredSummary}`
          : `${loans.length} SSS loan${loans.length === 1 ? "" : "s"} · all employers`}
      </p>
      <SssLoansPrintPreview loans={sortedPrintLoans} applicableMonth={applicableMonth} />
      <LoanTable
        provider="SSS"
        loans={filteredLoans}
        employees={employees}
        employers={employers}
        showEmployerColumn
        hideToolbar
        sortColumn={loanSort.column}
        sortDirection={loanSort.direction}
        onSortToggle={toggleLoanSort}
        monthlyAmortizationTotal={monthlyAmortizationTotal}
        employeeCount={employeeCount}
        onView={setViewingLoan}
        onEdit={setEditingLoan}
        onDelete={requestDelete}
        onRefresh={() => router.refresh()}
      />

      {viewingLoan && (
        <SssLoanDetailsDialog
          loan={viewingLoan}
          onClose={() => setViewingLoan(null)}
          onDelete={requestDelete}
          onUpdate={(loan) => {
            setViewingLoan(null);
            setEditingLoan(loan);
          }}
        />
      )}
      <ProviderLoansDialogs
        provider="SSS"
        employees={employees}
        addingLoan={addingLoan}
        addingEmployeeId={addingEmployeeId}
        editingLoan={editingLoan}
        deletingLoan={deletingLoan}
        deleteBusy={deleteBusy}
        deleteError={deleteError}
        onCloseAdd={() => {
          setAddingLoan(false);
          setAddingEmployeeId(undefined);
        }}
        onAddSaved={() => {
          setAddingLoan(false);
          setAddingEmployeeId(undefined);
          setWarning("");
          setNotice("SSS loan saved.");
          router.refresh();
        }}
        onCloseEdit={() => setEditingLoan(null)}
        onEditSaved={() => {
          setEditingLoan(null);
          router.refresh();
        }}
        onCancelDelete={() => setDeletingLoan(null)}
        onConfirmDelete={() => void handleDelete()}
      />
    </main>
  );
}
