export type PaymentsAgency = "sss" | "pagibig" | "philhealth";

export type PaymentsAgencyOption = {
  key: PaymentsAgency;
  label: string;
  description: string;
  providerNumberLabel: string;
};

export const PAYMENTS_AGENCIES: PaymentsAgencyOption[] = [
  { key: "sss", label: "SSS", description: "Contribution and loan payments", providerNumberLabel: "SSS Number" },
  { key: "pagibig", label: "Pag-IBIG", description: "Member savings, MP2, and loan payments", providerNumberLabel: "Pag-IBIG Number" },
  { key: "philhealth", label: "PhilHealth", description: "Monthly contribution payments", providerNumberLabel: "PhilHealth Number" },
];

export const PAYMENTS_HOME_HREF = "/payments";

/**
 * `/payments?employerId=…` opens that employer's profile on the Payments page.
 * Built here (rather than inline) so the URL contract lives in one place.
 */
export function paymentsEmployersHref(employerId: string): string {
  return withQuery(PAYMENTS_HOME_HREF, { employerId });
}

export function isPaymentsAgency(value: unknown): value is PaymentsAgency {
  return value === "sss" || value === "pagibig" || value === "philhealth";
}

export function paymentsAgencyLabel(agency: PaymentsAgency): string {
  return PAYMENTS_AGENCIES.find((option) => option.key === agency)?.label ?? "SSS";
}

/** Builds `href` with the given query values, dropping empty ones. */
export function withQuery(href: string, params: Record<string, string | null | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === "") continue;
    search.set(key, value);
  }
  const query = search.toString();
  return query ? `${href}?${query}` : href;
}

/** Path of an agency's page inside the Payments module. */
export function paymentsAgencyHref(agency: PaymentsAgency): string {
  return `${PAYMENTS_HOME_HREF}/${agency}`;
}

/** Path of the SSS list for one contribution/loan kind. */
export function sssPaymentsListHref(employerId: string, kind: "CONTRIBUTION" | "LOAN"): string {
  return withQuery(`${PAYMENTS_HOME_HREF}/sss`, { employerId, kind });
}

/** Path of the standalone "Generate Contribution Report" form for an employer. */
export function sssContributionNewHref(employerId: string, extras: Record<string, string> = {}): string {
  return withQuery(`${PAYMENTS_HOME_HREF}/sss/new`, { employerId, provider: "sss", ...extras });
}

/** New-report route for the selected SSS Payments tab. Pass `extras.draftId` to reopen a saved draft. */
export function sssPaymentsNewReportHref(
  employerId: string,
  kind: "CONTRIBUTION" | "LOAN",
  extras: { draftId?: string } = {},
): string {
  if (kind === "LOAN") {
    return withQuery(`${PAYMENTS_HOME_HREF}/sss/loans/new`, { employerId, kind, from: "sss-payments", ...extras });
  }
  return sssContributionNewHref(employerId, { from: "sss-payments", ...extras });
}

/** Return destination for the standalone SSS Loan report editor. */
export function sssLoanReportReturnHref(employerId: string, from: string | null): string {
  return from === "sss-payments"
    ? sssPaymentsListHref(employerId, "LOAN")
    : paymentsEmployersHref(employerId);
}

/** Agency tab keys for the pages that expose more than one employer view. */
export type PagibigPaymentsTab = "payments" | "members";
export type PhilhealthPaymentsTab = "reports" | "employees";

/** Path of a Pag-IBIG employer view (payments/`PIF` or members/`Employee List`). */
export function pagibigPaymentsHref(employerId: string, tab: PagibigPaymentsTab = "payments"): string {
  return withQuery(`${PAYMENTS_HOME_HREF}/pagibig`, { employerId, view: tab });
}

/** Path of a PhilHealth employer view (reports or employees). */
export function philhealthPaymentsHref(employerId: string, tab: PhilhealthPaymentsTab = "reports"): string {
  return withQuery(`${PAYMENTS_HOME_HREF}/philhealth`, { employerId, view: tab });
}

/**
 * Maps a legacy `/reports/...` path to its `/payments/...` equivalent and keeps
 * the query string. Returns `null` when the path is not part of the reports module.
 *
 * The only structural change is `/reports/contributions?kind=LOAN`, which used to
 * open the SSS loan list: it now goes to the SSS page with the Loan tab selected.
 */
export function legacyReportsRedirectTarget(pathname: string, search: string): string | null {
  if (pathname !== "/reports" && !pathname.startsWith("/reports/")) return null;
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);

  if (pathname === "/reports/contributions" && params.get("kind") === "LOAN") {
    params.set("kind", "LOAN");
    return withQuery(`${PAYMENTS_HOME_HREF}/sss`, Object.fromEntries(params.entries()));
  }

  if (pathname === "/reports/pagibig/payments") {
    params.set("view", "payments");
    return withQuery(`${PAYMENTS_HOME_HREF}/pagibig`, Object.fromEntries(params.entries()));
  }

  const base = pathname === "/reports"
    ? PAYMENTS_HOME_HREF
    : `${PAYMENTS_HOME_HREF}/${pathname.slice("/reports/".length)}`;
  return withQuery(base, Object.fromEntries(params.entries()));
}
