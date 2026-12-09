import type { PaymentsAgency } from "@/lib/payments";

/** Read-only employer projection returned by `GET /api/employers?summary=1`. */
export type PaymentsEmployerRecord = {
  id: number;
  name: string;
  company: string | null;
  status: string;
  logo: string | null;
  branches: string | null;
  shortAddress: string | null;
  longAddress: string | null;
  sss: string | null;
  hdmf: string | null;
  phic: string | null;
  employeeCount: number;
};

export type EmployerRosterEntry = { id: number; name: string };

const text = (value: unknown): string | null => typeof value === "string" && value.trim() ? value.trim() : null;

const record = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid employer response");
  return value as Record<string, unknown>;
};

export function buildEmployerRecord(value: unknown): PaymentsEmployerRecord {
  const data = record(value);
  const id = Number(data.id);
  if (!Number.isSafeInteger(id) || id <= 0) throw new Error("Invalid employer response");
  if (typeof data.name !== "string" || !data.name.trim()) throw new Error("Invalid employer response");
  const counts = data._count && typeof data._count === "object" ? data._count as Record<string, unknown> : {};
  const employeeCount = Number(counts.employees);
  return {
    id,
    name: data.name.trim(),
    company: text(data.company),
    status: text(data.status) ?? "Active",
    logo: text(data.logo),
    branches: text(data.branches),
    shortAddress: text(data.shortAddress),
    longAddress: text(data.longAddress),
    sss: text(data.sss),
    hdmf: text(data.hdmf),
    phic: text(data.phic),
    employeeCount: Number.isSafeInteger(employeeCount) && employeeCount > 0 ? employeeCount : 0,
  };
}

export function buildEmployerRoster(value: unknown): EmployerRosterEntry[] {
  if (!Array.isArray(value)) throw new Error("Invalid employer list response");
  return value.map((item) => {
    const data = record(item);
    const id = Number(data.id);
    if (!Number.isSafeInteger(id) || id <= 0 || typeof data.name !== "string" || !data.name.trim()) {
      throw new Error("Invalid employer list response");
    }
    return { id, name: data.name.trim() };
  });
}

/** Address shown under the employer name: the full registered address first. */
export function employerAddress(employer: PaymentsEmployerRecord | null): string | null {
  if (!employer) return null;
  return employer.longAddress || employer.shortAddress;
}

/** SSS number shown under the address. */
export function employerSssNumber(employer: PaymentsEmployerRecord | null): string | null {
  return employer?.sss?.trim() || null;
}

/** Provider number used when opening an agency page from the employer page. */
export function employerProviderNumber(employer: PaymentsEmployerRecord | null, agency: PaymentsAgency): string | null {
  if (!employer) return null;
  const value = agency === "sss" ? employer.sss : agency === "pagibig" ? employer.hdmf : employer.phic;
  return value?.trim() || null;
}

/** Validates a raw `?employerId=` query value; returns `""` when missing or malformed. */
export function parseEmployerId(value: string | null | undefined): string {
  if (!value || !/^\d+$/.test(value)) return "";
  const numeric = Number(value);
  return Number.isSafeInteger(numeric) && numeric > 0 ? value : "";
}
