"use client";

import type { Dispatch, SetStateAction } from "react";
import type { Member } from '@/components/pagibig/contributions/pagibig-reports/shared/types';

/**
 * Deletes a saved Pag-IBIG account (and its loan records) for the selected
 * employer/year. The API is admin-only; the caller hides the action otherwise.
 */
export function useDeletePagibigAccount({
  selectedEmployerId,
  accountYear,
  setMembers,
  setError,
  setNotice,
}: {
  selectedEmployerId: string;
  accountYear: string;
  setMembers: Dispatch<SetStateAction<Member[]>>;
  setError: (message: string) => void;
  setNotice: (message: string) => void;
}) {
  return async (member: Member) => {
    setError("");
    const query = new URLSearchParams({
      employerId: selectedEmployerId,
      employeeId: String(member.id),
      year: accountYear,
    });
    try {
      const response = await fetch(`/api/reports/pagibig/members?${query.toString()}`, { method: "DELETE" });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error((data as { error?: string } | null)?.error || "Unable to delete Pag-IBIG account");
      setMembers((current) => current.map((item) => (
        item.id === member.id ? { ...item, pagIbigAccount: null } : item
      )));
      setNotice("Pag-IBIG account deleted.");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete Pag-IBIG account");
    }
  };
}
