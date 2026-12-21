/**
 * Pure rule: do two SSS report drafts describe the same work?
 *
 * The same employer + report type + applicable month/year + PRN is one draft.
 * Drafts without an employer are never matched (the employer is only known once
 * the editor has one selected).
 */
export type SssDraftIdentity = {
  kind: string;
  employerId: number | null;
  applicableMonth: number;
  applicableYear: number;
  prn: string;
};

/** Normalizes a PRN for comparison: trimmed and case-insensitive, like SSS's own entry. */
export function normalizeDraftPrn(prn: string): string {
  return prn.trim().toLocaleUpperCase();
}

export function isSameSssDraft(identity: SssDraftIdentity, candidate: SssDraftIdentity & { id?: number }, currentDraftId?: number | null): boolean {
  if (candidate.id !== undefined && currentDraftId !== undefined && currentDraftId !== null && candidate.id === currentDraftId) return false;
  if (identity.employerId === null || candidate.employerId === null) return false;
  return identity.kind === candidate.kind
    && identity.employerId === candidate.employerId
    && identity.applicableMonth === candidate.applicableMonth
    && identity.applicableYear === candidate.applicableYear
    && normalizeDraftPrn(identity.prn) === normalizeDraftPrn(candidate.prn);
}

/** User-facing conflict message naming the period and PRN that already have a draft. */
export function describeDuplicateSssDraft(identity: SssDraftIdentity, monthName: string): string {
  return `A ${identity.kind === "LOAN" ? "loan" : "contribution"} draft already exists for ${monthName} ${identity.applicableYear} with PRN ${identity.prn.trim()}. Open that draft instead of saving a duplicate.`;
}
