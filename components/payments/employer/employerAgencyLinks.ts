import { pagibigPaymentsHref, philhealthPaymentsHref, sssPaymentsListHref, type PaymentsAgency } from "@/lib/payments";

export type EmployerAgencyLinks = {
  label: string;
  /** The agency's default view — the primary "Open" target and first type segment. */
  primary: { label: string; href: (employerId: string) => string };
  /** Other views of the same agency, exposed as sibling type segments. */
  secondary: Array<{ label: string; href: (employerId: string) => string }>;
};

/** View labels for each agency, used by the breadcrumb and the review tabs. */
export const employerAgencyLinks: Record<PaymentsAgency, EmployerAgencyLinks> = {
  sss: {
    label: "SSS",
    primary: { label: "Contribution", href: (employerId) => sssPaymentsListHref(employerId, "CONTRIBUTION") },
    secondary: [{ label: "Loan", href: (employerId) => sssPaymentsListHref(employerId, "LOAN") }],
  },
  pagibig: {
    label: "Pag-IBIG",
    primary: { label: "Payments", href: (employerId) => pagibigPaymentsHref(employerId, "payments") },
    secondary: [{ label: "Members", href: (employerId) => pagibigPaymentsHref(employerId, "members") }],
  },
  philhealth: {
    label: "PhilHealth",
    primary: { label: "Reports", href: (employerId) => philhealthPaymentsHref(employerId, "reports") },
    secondary: [{ label: "Employee List", href: (employerId) => philhealthPaymentsHref(employerId, "employees") }],
  },
};
