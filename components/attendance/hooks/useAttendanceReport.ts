"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ATTENDANCE_PAGE_SIZE,
  buildDailyAttendanceRows,
  buildPrintAllItems,
  buildRangeAttendanceRows,
  collectAttendanceBranches,
  filterAttendanceRowsByBranch,
  localDateValue,
  localMonthStart,
  paginateAttendanceRows,
  readSavedRange,
  saveSavedRange,
  sortAttendanceRows,
  type AttendanceEmployee,
  type AttendanceListRow,
  type AttendanceSort,
  type PrintAllItem,
} from "@/lib/attendanceReport";

export type AttendanceRangeWindow = { from: string; to: string };

export type AttendanceScope = "range" | "day";

export type ReportTarget = { employee: AttendanceListRow; scope: AttendanceScope; autoPrint: boolean };

export type AttendanceNotice = { title: string; message: string };

export type AttendanceErrorReporter = (message: string) => void;

export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export async function requestJson(url: string, init?: RequestInit): Promise<Record<string, unknown>> {
  const response = await fetch(url, init);
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const message = typeof data.error === "string" ? data.error : "Request failed";
    throw new Error(message);
  }
  return data;
}

export function fetchRangeRecords(from: string, to: string, signal?: AbortSignal) {
  const params = new URLSearchParams({ from, to });
  return requestJson(`/api/attendance?${params}`, { signal }).then(
    (data) => (data.records as AttendanceEmployee[] | undefined) ?? [],
  );
}

export function fetchDailyRecords(date: string, signal?: AbortSignal) {
  return requestJson(`/api/attendance?date=${encodeURIComponent(date)}`, { signal }).then((data) => ({
    employees: (data.employees as AttendanceEmployee[] | undefined) ?? [],
    totalImported: typeof data.totalImported === "number" ? data.totalImported : 0,
  }));
}

/**
 * Owns the attendance page's data lifecycle (daily + range reports, restore of
 * the last range, refresh, upload and delete) and the derived sorted/paginated
 * rows. Paging is clamped at render time rather than reset in an effect, so
 * filter/sort changes never render a stale out-of-range page.
 */
export function useAttendanceReport() {
  const [date, setDate] = useState(() => localDateValue());
  const [employees, setEmployees] = useState<AttendanceEmployee[]>([]);
  const [rangeRecords, setRangeRecords] = useState<AttendanceEmployee[] | null>(null);
  const [rangeLabel, setRangeLabel] = useState("");
  const [rangeWindow, setRangeWindow] = useState<AttendanceRangeWindow | null>(null);
  const [reportFrom, setReportFrom] = useState(localMonthStart);
  const [reportTo, setReportTo] = useState(localDateValue);
  const [branchFilter, setBranchFilter] = useState("");
  const [attendanceSort, setAttendanceSort] = useState<AttendanceSort>({ column: "name", direction: "asc" });
  const [dailyPage, setDailyPage] = useState(1);
  const [rangePage, setRangePage] = useState(1);
  const [totalImported, setTotalImported] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [rangeLoading, setRangeLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState("");

  // Monotonic request ids so a slow response can never overwrite a newer one.
  const dailyRequestId = useRef(0);
  const rangeRequestId = useRef(0);

  const applyDaily = useCallback((data: { employees: AttendanceEmployee[]; totalImported: number }) => {
    setEmployees(data.employees);
    setTotalImported(data.totalImported);
  }, []);

  const loadDaily = useCallback(async (targetDate: string, signal?: AbortSignal) => {
    const id = ++dailyRequestId.current;
    const data = await fetchDailyRecords(targetDate, signal);
    if (id === dailyRequestId.current && !signal?.aborted) applyDaily(data);
  }, [applyDaily]);

  const loadRange = useCallback(async (from: string, to: string, signal?: AbortSignal) => {
    const id = ++rangeRequestId.current;
    const records = await fetchRangeRecords(from, to, signal);
    if (id === rangeRequestId.current && !signal?.aborted) setRangeRecords(records);
    return records;
  }, []);

  // Initial load and reload whenever the daily date changes.
  useEffect(() => {
    const controller = new AbortController();
    const run = async () => {
      setLoading(true);
      setMessage("");
      try {
        await loadDaily(date, controller.signal);
      } catch (error) {
        if (!controller.signal.aborted) setMessage(errorMessage(error, "Unable to load attendance report"));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void run();
    return () => controller.abort();
  }, [date, loadDaily]);

  /**
   * Point the daily view at a new date (after generating/restoring a range) and
   * refresh its rows silently — a daily failure must not surface over the range.
   */
  const syncDaily = useCallback((nextDate: string) => {
    setDate(nextDate);
    setDailyPage(1);
    void loadDaily(nextDate).catch(() => {
      // The range report is already visible; a daily refresh failure is not fatal.
    });
  }, [loadDaily]);

  // Restore the last saved range after hydration so SSR markup stays deterministic.
  useEffect(() => {
    const saved = readSavedRange();
    if (!saved) return;
    let active = true;
    const run = async () => {
      try {
        await Promise.resolve();
        if (!active) return;
        setReportFrom(saved.from);
        setReportTo(saved.to);
        if (!saved.active) return;
        const records = await fetchRangeRecords(saved.from, saved.to);
        if (!active) return;
        setRangeRecords(records);
        setRangeLabel(`${saved.from} to ${saved.to}`);
        setRangeWindow({ from: saved.from, to: saved.to });
        syncDaily(saved.to);
      } catch {
        // Ignore restore failures; the user can generate the report again.
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [syncDaily]);

  /* ------------------------------ Derived rows ------------------------------ */

  const dailyRows = buildDailyAttendanceRows(employees);
  const rangeRows = buildRangeAttendanceRows(rangeRecords ?? []);
  const branches = collectAttendanceBranches(dailyRows, rangeRows);
  const filteredEmployees = filterAttendanceRowsByBranch(dailyRows, branchFilter);
  const filteredRangeRows = rangeRecords ? filterAttendanceRowsByBranch(rangeRows, branchFilter) : null;
  const sortedDailyRows = sortAttendanceRows(filteredEmployees, attendanceSort);
  const sortedRangeRows = filteredRangeRows ? sortAttendanceRows(filteredRangeRows, attendanceSort) : null;

  const dailyPagination = paginateAttendanceRows(sortedDailyRows, dailyPage, ATTENDANCE_PAGE_SIZE);
  const rangePagination = paginateAttendanceRows(sortedRangeRows ?? [], rangePage, ATTENDANCE_PAGE_SIZE);

  const printAllItems: PrintAllItem[] = buildPrintAllItems(rangeRecords, filteredRangeRows, filteredEmployees);
  const printOffset: AttendanceRangeWindow = {
    from: rangeWindow?.from ?? reportFrom,
    to: rangeWindow?.to ?? reportTo,
  };

  /* -------------------------------- Actions -------------------------------- */

  const applyBranchFilter = useCallback((next: string) => {
    setBranchFilter(next);
    setDailyPage(1);
    setRangePage(1);
  }, []);

  const toggleSort = useCallback((column: AttendanceSort["column"]) => {
    setAttendanceSort((current) => ({
      column,
      direction: current.column === column && current.direction === "asc" ? "desc" : "asc",
    }));
    setDailyPage(1);
    setRangePage(1);
  }, []);

  const generateRangeReport = useCallback(async () => {
    if (reportFrom > reportTo) {
      setMessage("The from date must be on or before the to date.");
      return;
    }
    setRangeLoading(true);
    setMessage("");
    try {
      await loadRange(reportFrom, reportTo);
      setRangeLabel(`${reportFrom} to ${reportTo}`);
      setRangeWindow({ from: reportFrom, to: reportTo });
      setRangePage(1);
      saveSavedRange(reportFrom, reportTo, true);
      syncDaily(reportTo);
    } catch (error) {
      setMessage(errorMessage(error, "Unable to generate attendance report"));
    } finally {
      setRangeLoading(false);
    }
  }, [reportFrom, reportTo, loadRange, syncDaily]);

  const refreshReport = useCallback(async () => {
    setRefreshing(true);
    setMessage("");
    try {
      if (rangeRecords && rangeWindow) {
        await loadRange(rangeWindow.from, rangeWindow.to);
      } else {
        await loadDaily(date);
      }
    } catch (error) {
      setMessage(errorMessage(error, "Unable to refresh the attendance report"));
    } finally {
      setRefreshing(false);
    }
  }, [rangeRecords, rangeWindow, loadRange, loadDaily, date]);

  /** Reloads whichever lists are visible after a data change (upload/delete). */
  const reloadVisibleReports = useCallback(async () => {
    const results = await Promise.allSettled([
      loadDaily(date),
      rangeWindow ? loadRange(rangeWindow.from, rangeWindow.to) : Promise.resolve(null),
    ]);
    const rejected = results.find((result): result is PromiseRejectedResult => result.status === "rejected");
    if (rejected) throw rejected.reason;
  }, [date, rangeWindow, loadDaily, loadRange]);

  const backupRecords = useCallback(async () => {
    setMessage("");
    try {
      const response = await fetch("/api/attendance?format=csv");
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Unable to back up attendance records");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `attendance-backup-${localDateValue()}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      setMessage(errorMessage(error, "Unable to back up attendance records"));
    }
  }, []);

  const deleteAllRecords = useCallback(async (): Promise<AttendanceNotice | null> => {
    setDeleting(true);
    setMessage("");
    try {
      const data = await requestJson("/api/attendance", { method: "DELETE" });
      await reloadVisibleReports().catch((refreshError) => {
        setMessage(errorMessage(refreshError, "Unable to refresh the attendance report"));
      });
      return {
        title: "Records deleted",
        message: typeof data.message === "string" && data.message
          ? data.message
          : "All uploaded attendance records have been deleted.",
      };
    } catch (error) {
      setMessage(errorMessage(error, "Unable to delete attendance records"));
      return null;
    } finally {
      setDeleting(false);
    }
  }, [reloadVisibleReports]);

  return {
    // state
    date,
    reportFrom,
    setReportFrom,
    reportTo,
    setReportTo,
    rangeRecords,
    rangeLabel,
    branchFilter,
    attendanceSort,
    totalImported,
    loading,
    rangeLoading,
    refreshing,
    deleting,
    message,
    // derived
    branches,
    filteredEmployees,
    dailyPagination,
    rangePagination,
    printAllItems,
    printOffset,
    // actions
    applyBranchFilter,
    toggleSort,
    setDailyPage,
    setRangePage,
    generateRangeReport,
    refreshReport,
    reloadVisibleReports,
    backupRecords,
    deleteAllRecords,
  };
}

export type AttendanceReportState = ReturnType<typeof useAttendanceReport>;
