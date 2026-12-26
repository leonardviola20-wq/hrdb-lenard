"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { SalesEntryBranch, SalesEntryCalculations, SalesEntryInput } from "@/lib/salesEntry";
import { getPreviousSalesEntryAnalyticsMonthRange, getSalesEntryAnalyticsFallbackRange } from "@/lib/salesEntryAnalytics";

export type SalesEntryCardType = { id: number; name: string };
export type SalesEntryCreateCardTypeResult =
  | { ok: true; cardType: SalesEntryCardType }
  | { ok: false; error: string };
export type SalesEntryDeleteResult = { ok: true } | { ok: false; error: string };
export type SalesEntryRecord = SalesEntryInput & SalesEntryCalculations & {
  id: number;
  employerName: string;
  address: string | null;
};

type SaveResult = { ok: true } | { ok: false; error: string };
type SalesEntryResponse = {
  branches: SalesEntryBranch[];
  cardTypes: SalesEntryCardType[];
  entries: SalesEntryRecord[];
  analyticsEntries: SalesEntryRecord[];
  canDeleteCardTypes: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSalesEntryBranch(value: unknown): value is SalesEntryBranch {
  return isRecord(value)
    && typeof value.key === "string"
    && typeof value.employerId === "number"
    && typeof value.name === "string"
    && (typeof value.address === "string" || value.address === null)
    && (typeof value.contactNumber === "string" || value.contactNumber === null)
    && (typeof value.logo === "string" || value.logo === null);
}

function isCardType(value: unknown): value is SalesEntryCardType {
  return isRecord(value) && typeof value.id === "number" && typeof value.name === "string";
}

function isSalesEntryRecord(value: unknown): value is SalesEntryRecord {
  if (!isRecord(value) || typeof value.id !== "number" || typeof value.date !== "string"
    || typeof value.branch !== "string" || typeof value.employerName !== "string"
    || !(typeof value.address === "string" || value.address === null)
    || !Array.isArray(value.cardPayments)
    || !Array.isArray(value.refundItems)) return false;
  const amounts = [
    "grossSales", "serviceCharge", "deliveryCharge", "tip", "lessVat", "grossRefund", "localTax",
    "seniorDiscount", "pwdDiscount", "promoDiscount",
    "cashTender", "grabSales", "gcashPayment", "refund", "vatSales", "vatCollected", "vatExempt", "pax",
    "tableCount", "netSales", "discounts", "grossReceipts", "cards", "refunds", "totalCollection",
    "averageSalesPerPax",
  ];
  return amounts.every((key) => typeof value[key] === "number")
    && typeof value.employerId === "number"
    && value.cardPayments.every((payment: unknown) =>
      isRecord(payment)
      && typeof payment.cardTypeId === "number"
      && typeof payment.cardName === "string"
      && typeof payment.amount === "number",
    )
    && value.refundItems.every((item: unknown) =>
      isRecord(item)
      && typeof item.id === "number"
      && typeof item.name === "string"
      && typeof item.amount === "number",
    );
}

function isSalesEntryResponse(value: unknown): value is SalesEntryResponse {
  return isRecord(value)
    && Array.isArray(value.branches)
    && value.branches.every(isSalesEntryBranch)
    && Array.isArray(value.cardTypes)
    && value.cardTypes.every(isCardType)
    && Array.isArray(value.entries)
    && value.entries.every(isSalesEntryRecord)
    && Array.isArray(value.analyticsEntries)
    && value.analyticsEntries.every(isSalesEntryRecord)
    && typeof value.canDeleteCardTypes === "boolean";
}

function apiError(payload: unknown, fallback: string) {
  return isRecord(payload) && typeof payload.error === "string" ? payload.error : fallback;
}

function currentMonth() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function currentMonthLastDate() {
  const date = new Date();
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  return `${currentMonth()}-${String(lastDay).padStart(2, "0")}`;
}

function buildSalesEntryUrl(
  month: string,
  employerId: number | null,
  branchName: string,
  analyticsFrom: string,
  analyticsTo: string,
) {
  const params = new URLSearchParams({ month });
  params.set("analyticsFrom", analyticsFrom);
  params.set("analyticsTo", analyticsTo);
  if (employerId !== null && branchName) {
    params.set("employerId", String(employerId));
    params.set("branch", branchName);
  }
  return `/api/sales-entry?${params}`;
}

function getSearchSnapshot() {
  return typeof window === "undefined" ? "" : window.location.search;
}

function getServerSearchSnapshot() {
  return "";
}

function subscribeSearch() {
  return () => {};
}

function readSalesEntryScopeFromSearch(search: string) {
  const params = new URLSearchParams(search);
  return { month: params.get("month") ?? "", branch: params.get("branch") ?? "" };
}

function writeSalesEntryScopeToUrl(branch: string, month: string) {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams(window.location.search);
  if (branch) params.set("branch", branch);
  else params.delete("branch");
  if (branch && month) params.set("month", month);
  else params.delete("month");
  const next = `${window.location.pathname}?${params.toString()}`;
  window.history.replaceState(null, "", next);
}

export function useSalesEntryData() {
  const search = useSyncExternalStore(subscribeSearch, getSearchSnapshot, getServerSearchSnapshot);
  const urlScope = readSalesEntryScopeFromSearch(search);
  const [userMonth, setUserMonth] = useState<string | null>(null);
  const [analyticsDateFrom, setAnalyticsDateFromState] = useState(() => `${currentMonth()}-01`);
  const [analyticsDateTo, setAnalyticsDateToState] = useState(currentMonthLastDate);
  const [entryMonthFilter, setEntryMonthFilter] = useState("");
  const [entryYearFilter, setEntryYearFilter] = useState("");
  const [userRequestedBranchKey, setUserRequestedBranchKey] = useState<string | null>(null);
  const [userConfirmedBranchKey, setUserConfirmedBranchKey] = useState<string | null>(null);
  const [userScopeApplies, setUserScopeApplies] = useState(false);
  const month = userScopeApplies && userMonth !== null ? userMonth : (urlScope.month || currentMonth());
  const setMonth = useCallback((nextMonth: string) => {
    setUserScopeApplies(true);
    setUserMonth(nextMonth);
  }, []);
  const setAnalyticsDateFrom = useCallback((nextDate: string) => {
    if (!nextDate) return;
    setAnalyticsDateFromState(nextDate);
    setAnalyticsDateToState((currentDate) => nextDate > currentDate ? nextDate : currentDate);
  }, []);
  const setAnalyticsDateTo = useCallback((nextDate: string) => {
    if (!nextDate) return;
    setAnalyticsDateToState(nextDate);
    setAnalyticsDateFromState((currentDate) => currentDate > nextDate ? nextDate : currentDate);
  }, []);
  const setAnalyticsDateRange = useCallback((nextFrom: string, nextTo: string) => {
    if (!nextFrom || !nextTo) return;
    setAnalyticsDateFromState(nextFrom);
    setAnalyticsDateToState(nextTo);
  }, []);
  const requestedBranchKey = userRequestedBranchKey !== null ? userRequestedBranchKey : urlScope.branch;
  const confirmedBranchKey = userConfirmedBranchKey !== null ? userConfirmedBranchKey : urlScope.branch;
  const setRequestedBranchKey = useCallback((nextKey: string) => setUserRequestedBranchKey(nextKey), []);
  const setConfirmedBranchKey = useCallback((nextKey: string) => setUserConfirmedBranchKey(nextKey), []);
  const [branches, setBranches] = useState<SalesEntryBranch[]>([]);
  const [branchesLoaded, setBranchesLoaded] = useState(false);
  const [cardTypes, setCardTypes] = useState<SalesEntryCardType[]>([]);
  const [entries, setEntries] = useState<SalesEntryRecord[]>([]);
  const [analyticsEntries, setAnalyticsEntries] = useState<SalesEntryRecord[]>([]);
  const [fallbackAnalytics, setFallbackAnalytics] = useState<{
    key: string;
    from: string;
    to: string;
    entries: SalesEntryRecord[];
  } | null>(null);
  const [loadedRequestKey, setLoadedRequestKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [manualError, setManualError] = useState<string | null>(null);
  const [canDeleteCardTypes, setCanDeleteCardTypes] = useState(false);

  const selectedBranch = branches.find((branch) => branch.key === confirmedBranchKey) ?? null;
  const branchToConfirm = branches.find((branch) => branch.key === requestedBranchKey) ?? null;
  const analyticsBranch = selectedBranch ?? branchToConfirm;
  const scopeKey = `${month}|${analyticsBranch?.key ?? ""}|${analyticsDateFrom}|${analyticsDateTo}`;
  const requestKey = `${scopeKey}|${refreshVersion}`;
  const selectedEmployerId = analyticsBranch?.employerId ?? null;
  const selectedBranchName = analyticsBranch?.name ?? "";

  const confirmBranch = useCallback(() => {
    if (branchToConfirm) {
      setEntryMonthFilter("");
      setEntryYearFilter("");
      setUserRequestedBranchKey(branchToConfirm.key);
      setUserConfirmedBranchKey(branchToConfirm.key);
    }
  }, [branchToConfirm]);

  const changeBranch = useCallback(() => {
    setEntryMonthFilter("");
    setEntryYearFilter("");
    const keepKey = branchToConfirm?.key ?? "";
    setUserRequestedBranchKey(keepKey);
    setUserConfirmedBranchKey("");
    writeSalesEntryScopeToUrl("", "");
  }, [branchToConfirm]);

  useEffect(() => {
    if (!selectedBranch) return;
    writeSalesEntryScopeToUrl(selectedBranch.key, month);
  }, [selectedBranch, month]);

  useEffect(() => {
    const controller = new AbortController();
    const requestScope = requestKey;

    async function load() {
      try {
        const response = await fetch(buildSalesEntryUrl(
          month,
          selectedEmployerId,
          selectedBranchName,
          analyticsDateFrom,
          analyticsDateTo,
        ), {
          cache: "no-store",
          signal: controller.signal,
        });
        const payload: unknown = await response.json().catch(() => null);
        if (!response.ok) throw new Error(apiError(payload, "Unable to load Sales Entry"));
        if (!isSalesEntryResponse(payload)) throw new Error("Invalid Sales Entry response");
        if (controller.signal.aborted) return;
        setBranches(payload.branches);
        setBranchesLoaded(true);
        setCardTypes(payload.cardTypes);
        setEntries(payload.entries);
        setAnalyticsEntries(payload.analyticsEntries);
        setCanDeleteCardTypes(payload.canDeleteCardTypes);
        setError(null);
        setManualError(null);
        setLoadedRequestKey(requestScope);
      } catch (loadError) {
        if (controller.signal.aborted) return;
        setEntries([]);
        setAnalyticsEntries([]);
        setError(loadError instanceof Error ? loadError.message : "Unable to load Sales Entry");
        setLoadedRequestKey(requestScope);
      }
    }

    void load();
    return () => controller.abort();
  }, [month, selectedEmployerId, selectedBranchName, analyticsDateFrom, analyticsDateTo, requestKey]);

  const analyticsLoaded = loadedRequestKey === requestKey;
  const analyticsFallbackRange = analyticsLoaded
    ? getSalesEntryAnalyticsFallbackRange(
        analyticsEntries,
        branches,
        branches.map((branch) => branch.key),
        analyticsDateFrom,
        analyticsDateTo,
      )
    : null;
  const analyticsFallbackKey = analyticsFallbackRange
    ? `${analyticsFallbackRange.from}|${analyticsFallbackRange.to}|${refreshVersion}|${analyticsDateFrom}|${analyticsDateTo}`
    : "";

  useEffect(() => {
    if (!analyticsFallbackKey) return;
    const controller = new AbortController();
    const [fallbackFrom, fallbackTo] = analyticsFallbackKey.split("|");
    if (!fallbackFrom || !fallbackTo) return;

    async function loadFallback() {
      let range: { from: string; to: string } | null = { from: fallbackFrom, to: fallbackTo };
      try {
        for (let step = 0; range && step < 24; step += 1) {
          const response = await fetch(buildSalesEntryUrl(
            month,
            selectedEmployerId,
            selectedBranchName,
            range.from,
            range.to,
          ), {
            cache: "no-store",
            signal: controller.signal,
          });
          const payload: unknown = await response.json().catch(() => null);
          if (!response.ok || !isSalesEntryResponse(payload)) return;
          if (controller.signal.aborted) return;
          if (payload.analyticsEntries.length) {
            setFallbackAnalytics({ key: analyticsFallbackKey, from: range.from, to: range.to, entries: payload.analyticsEntries });
            setAnalyticsDateRange(range.from, range.to);
            return;
          }
          range = getPreviousSalesEntryAnalyticsMonthRange(range.from);
        }
      } catch {
        // Fallback analytics are optional; keep the current-month empty view on failure.
      }
    }

    void loadFallback();
    return () => controller.abort();
  }, [analyticsFallbackKey, month, selectedEmployerId, selectedBranchName, setAnalyticsDateRange]);

  const activeFallback = fallbackAnalytics && fallbackAnalytics.key === analyticsFallbackKey ? fallbackAnalytics : null;

  const saveEntry = useCallback(async (input: SalesEntryInput, id?: number): Promise<SaveResult> => {
    try {
      const response = await fetch(id ? `/api/sales-entry/${id}` : "/api/sales-entry", {
        method: id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(apiError(payload, "Unable to save Sales Entry"));
      const nextMonth = input.date.slice(0, 7);
      setAnalyticsDateFrom(`${nextMonth}-01`);
      setAnalyticsDateTo(input.date);
      const nextBranch = branches.find(
        (branch) => branch.employerId === input.employerId && branch.name === input.branch,
      ) ?? selectedBranch;
      setMonth(nextMonth);
      if (nextBranch) {
        setRequestedBranchKey(nextBranch.key);
        setConfirmedBranchKey(nextBranch.key);
      }
      setRefreshVersion((version) => version + 1);
      return { ok: true };
    } catch (saveError) {
      return { ok: false, error: saveError instanceof Error ? saveError.message : "Unable to save Sales Entry" };
    }
  }, [
    branches,
    selectedBranch,
    setAnalyticsDateFrom,
    setAnalyticsDateTo,
    setMonth,
    setRequestedBranchKey,
    setConfirmedBranchKey,
  ]);

  const deleteEntry = useCallback(async (id: number): Promise<SaveResult> => {
    try {
      const response = await fetch(`/api/sales-entry/${id}`, { method: "DELETE" });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(apiError(payload, "Unable to delete Sales Entry"));
      setRefreshVersion((version) => version + 1);
      return { ok: true };
    } catch (deleteError) {
      return { ok: false, error: deleteError instanceof Error ? deleteError.message : "Unable to delete Sales Entry" };
    }
  }, []);

  const createCardType = useCallback(async (name: string): Promise<SalesEntryCreateCardTypeResult> => {
    try {
      const response = await fetch("/api/sales-entry/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(apiError(payload, "Unable to add card type"));
      if (!isRecord(payload) || !isCardType(payload.cardType)) throw new Error("Invalid card type response");
      const cardType = payload.cardType;
      setCardTypes((current) => [...current, cardType].sort((first, second) => first.name.localeCompare(second.name)));
      return { ok: true as const, cardType };
    } catch (createError) {
      return { ok: false as const, error: createError instanceof Error ? createError.message : "Unable to add card type" };
    }
  }, []);

  const deleteCardType = useCallback(async (id: number): Promise<SalesEntryDeleteResult> => {
    try {
      const response = await fetch(`/api/sales-entry/cards/${id}`, { method: "DELETE" });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(apiError(payload, "Unable to delete card type"));
      setCardTypes((current) => current.filter((cardType) => cardType.id !== id));
      return { ok: true };
    } catch (deleteError) {
      return { ok: false, error: deleteError instanceof Error ? deleteError.message : "Unable to delete card type" };
    }
  }, []);

  const loading = loadedRequestKey !== requestKey;
  const analyticsLoading = loading;
  const analyticsChartDateFrom = activeFallback ? activeFallback.from : analyticsDateFrom;
  const analyticsChartDateTo = activeFallback ? activeFallback.to : analyticsDateTo;
  const filteredEntries = entries.filter((entry) =>
    (!entryYearFilter || entry.date.slice(0, 4) === entryYearFilter)
    && (!entryMonthFilter || entry.date.slice(5, 7) === entryMonthFilter),
  );
  const visibleEntries = loading ? [] : filteredEntries;
  const visibleError = loading ? null : error ?? manualError;

  return {
    month,
    setMonth,
    analyticsDateFrom,
    analyticsDateTo,
    analyticsChartDateFrom,
    analyticsChartDateTo,
    setAnalyticsDateFrom,
    setAnalyticsDateTo,
    setAnalyticsDateRange,
    entryMonthFilter,
    setEntryMonthFilter,
    entryYearFilter,
    setEntryYearFilter,
    branchKey: requestedBranchKey,
    setBranchKey: setRequestedBranchKey,
    branchesLoaded,
    confirmBranch,
    changeBranch,
    selectedBranch,
    analyticsBranch,
    branches,
    cardTypes,
    entries: visibleEntries,
    allEntries: loading ? [] : entries,
    analyticsEntries: analyticsLoading ? [] : (activeFallback ? activeFallback.entries : analyticsEntries),
    analyticsFallback: activeFallback !== null,
    analyticsLoading,
    loading,
    error: visibleError,
    setError: setManualError,
    saveEntry,
    deleteEntry,
    createCardType,
    deleteCardType,
    canDeleteCardTypes,
  };
}
