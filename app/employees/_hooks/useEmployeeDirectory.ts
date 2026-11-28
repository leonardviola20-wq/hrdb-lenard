"use client";

import { useEffect, useState, type Dispatch, type SetStateAction } from "react";

export type DirectoryEmployee = {
  id: number;
  firstName: string;
  middleName: string | null;
  lastName: string;
  dateOfBirth: string | null;
  age: number | null;
  maritalStatus: string | null;
  gender: string | null;
  address: string | null;
  emergencyName: string | null;
  emergencyNumber: string | null;
  emergencyRelation: string | null;
  emergencyAddress: string | null;
  biometricNo: string | null;
  dateStarted: string | null;
  endDate: string | null;
  sssNumber: string | null;
  pagIbigNumber: string | null;
  philHealth: string | null;
  tinNumber: string | null;
  remarks: string | null;
  status: string | null;
  email: string | null;
  mobileNumber: string | null;
  branch: string | null;
  position: string | null;
  jobLevel: string | null;
  supervisorId: number | null;
  photoUrl: string | null;
  requirementsBypassed: boolean;
  requirements: { requirementKey: string }[];
  bdoAccountNumbers: { id: number }[];
  assignedBy: string | null;
  assignedAt: string | null;
  employer: { id: number; name: string; company: string | null } | null;
};

export type DirectoryEmployer = { id: number; name: string; company: string | null };

export type EmployeeDirectoryFilters = {
  query: string;
  statusFilter: string;
  employerFilter: string;
  branchFilter: string;
};

/** Fallback branches, used when no BRANCH categories are configured. */
export const FALLBACK_BRANCHES = [
  "Arya 1", "Arya 2", "Yasuo", "Shangri-la", "Greenhills", "Magnolia",
  "MyDay", "Warehouse", "Office", "Vape", "Commissary", "Others",
];

/**
 * Module-level caches. They deliberately outlive the component so that navigating to a
 * profile and back does not refetch, and so the user's filters survive the round trip.
 */
let employeeDirectoryCache: DirectoryEmployee[] | null = null;

export let employeeDirectoryFilters: EmployeeDirectoryFilters = {
  query: "",
  statusFilter: "ACTIVE",
  employerFilter: "",
  branchFilter: "",
};

export function setEmployeeDirectoryFilters(next: EmployeeDirectoryFilters) {
  employeeDirectoryFilters = next;
}

/** Replaces the cached directory without touching component state. */
export function setEmployeeDirectoryCache(next: DirectoryEmployee[] | null) {
  employeeDirectoryCache = next;
}

export function clearEmployeeDirectoryCache() {
  employeeDirectoryCache = null;
}

type UseEmployeeDirectoryOptions = {
  clearSearchOnLoad: boolean;
};

/**
 * Loads the employee directory plus its supporting lookups (employers, branch categories,
 * current user) and owns the state that the page renders from.
 */
export function useEmployeeDirectory({ clearSearchOnLoad }: UseEmployeeDirectoryOptions) {
  const [employees, setEmployees] = useState<DirectoryEmployee[]>(() => employeeDirectoryCache ?? []);
  const [loading, setLoading] = useState(() => employeeDirectoryCache === null);
  const [query, setQuery] = useState(clearSearchOnLoad ? "" : employeeDirectoryFilters.query);
  const [employers, setEmployers] = useState<DirectoryEmployer[]>([]);
  const [configuredBranches, setConfiguredBranches] = useState<string[]>(FALLBACK_BRANCHES);
  const [message, setMessage] = useState("");
  const [showFirstEmployeePrompt, setShowFirstEmployeePrompt] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [canDeleteEmployees, setCanDeleteEmployees] = useState(false);

  useEffect(() => {
    let active = true;
    const loadingStartedAt = Date.now();

    fetch("/api/employees")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load employees");
        if (active) {
          employeeDirectoryCache = data.employees;
          setEmployees(data.employees);
          setShowFirstEmployeePrompt(data.employees.length === 0);
        }
      })
      .catch((error: Error) => {
        if (active && employeeDirectoryCache === null) setMessage(error.message);
      })
      .finally(() => {
        const remainingLoadingTime = employeeDirectoryCache === null
          ? Math.max(0, 600 - (Date.now() - loadingStartedAt))
          : 0;
        window.setTimeout(() => {
          if (active) setLoading(false);
        }, remainingLoadingTime);
      });

    fetch("/api/employers")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load employers");
        if (active) setEmployers(data.employers);
      })
      .catch((error: Error) => {
        if (active) setMessage(error.message);
      });

    fetch("/api/management/categories")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load employee categories");
        const categories = Array.isArray(data.categories) ? data.categories : [];
        const branchNames = categories
          .filter((category: { type?: unknown; name?: unknown; active?: unknown }) =>
            category.type === "BRANCH" && category.active === true && typeof category.name === "string")
          .map((category: { name: string }) => category.name);
        if (active) setConfiguredBranches(branchNames.length > 0 ? branchNames : FALLBACK_BRANCHES);
      })
      .catch((error: Error) => {
        console.warn("Unable to load employee branch categories:", error);
        if (active) setMessage(error.message);
      });

    fetch("/api/me")
      .then(async (response) => {
        if (!response.ok) return;
        const data = await response.json();
        setIsAdmin(data.user?.role === "ADMIN");
        setCanDeleteEmployees(data.user?.role === "ADMIN" || data.user?.role === "SUPER_USER");
      })
      .catch(() => { });

    return () => {
      active = false;
    };
  }, []);

  return {
    employees,
    setEmployees: setEmployees as Dispatch<SetStateAction<DirectoryEmployee[]>>,
    loading,
    setLoading,
    query,
    setQuery,
    employers,
    setEmployers: setEmployers as Dispatch<SetStateAction<DirectoryEmployer[]>>,
    configuredBranches,
    setConfiguredBranches: setConfiguredBranches as Dispatch<SetStateAction<string[]>>,
    message,
    setMessage,
    showFirstEmployeePrompt,
    setShowFirstEmployeePrompt,
    isAdmin,
    canDeleteEmployees,
  };
}
