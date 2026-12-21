export const PAGE_ACCESS_OPTIONS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/tasks", label: "Tasks" },
  { href: "/employees", label: "Employees" },
  { href: "/attendance", label: "Attendance" },
  { href: "/reports/sss", label: "Payments" },
  { href: "/loans/posted-reports", label: "Posted Reports" },
  { href: "/contacts", label: "Contacts" },
  { href: "/employers", label: "Employers" },
  { href: "/purchasing", label: "Purchasing" },
  { href: "/grab-sales", label: "Grab Sales" },
  { href: "/sales-entry", label: "Sales Entry" },
  { href: "/settings", label: "Account Settings" },
] as const;

const CHAT_PAGE_ACCESS = "/chat" as const;

export type PageAccessHref = (typeof PAGE_ACCESS_OPTIONS)[number]["href"] | typeof CHAT_PAGE_ACCESS;

export const DEFAULT_PAGE_ACCESS: PageAccessHref[] = ["/dashboard", "/tasks", "/settings"];

export function isPageAccessHref(value: unknown): value is PageAccessHref {
  return value === CHAT_PAGE_ACCESS || PAGE_ACCESS_OPTIONS.some((option) => option.href === value);
}

export function hasPageAccess(pathname: string, accessiblePages: readonly string[]) {
  if (pathname === CHAT_PAGE_ACCESS || pathname.startsWith(`${CHAT_PAGE_ACCESS}/`)) return true;
  // Payments is gated by the `/reports/sss` grant so existing permissions keep working.
  const isPaymentsRoute = pathname === "/payments" || pathname.startsWith("/payments/");
  if (isPaymentsRoute) return accessiblePages.some((page) => page.startsWith("/reports/"));
  return accessiblePages.some((page) => pathname === page || pathname.startsWith(`${page}/`))
    || (pathname === "/reports" && accessiblePages.some((page) => page.startsWith("/reports/")))
    || (pathname.startsWith("/reports/") && accessiblePages.some((page) => page.startsWith("/reports/")));
}

type PageAccessSubject = {
  role?: string | null;
  accessiblePages?: readonly string[] | null;
};

export function canViewPage(subject: PageAccessSubject | null | undefined, href: PageAccessHref) {
  if (!subject) return false;
  if (href === CHAT_PAGE_ACCESS) return true;
  if (subject.role === "ADMIN") return true;
  return Boolean(subject.accessiblePages?.includes(href));
}
