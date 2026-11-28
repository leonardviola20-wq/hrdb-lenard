import { formatGrabSaleMoney } from "@/lib/grab-sales";

/** Signed money for on-screen differences, e.g. `+1,234.50` / `−1,234.50` / `0.00`. */
export function signedMoney(value: number): string {
  if (value === 0) return formatGrabSaleMoney(0);
  return `${value > 0 ? "+" : "−"}${formatGrabSaleMoney(Math.abs(value))}`;
}

/** Signed whole count, e.g. `+12` / `−3` / `0`. */
export function signedCount(value: number): string {
  if (value === 0) return "0";
  return `${value > 0 ? "+" : "−"}${Math.abs(value)}`;
}

/** Percentage change text plus the readable tone class for it (null base = undefined growth). */
export function changeLabel(changePct: number | null): { text: string; tone: string } {
  if (changePct === null) return { text: "—", tone: "text-slate-700" };
  const rounded = Math.round(changePct * 10) / 10;
  if (rounded === 0) return { text: "0.0%", tone: "text-slate-700" };
  return {
    text: `${rounded > 0 ? "+" : "−"}${Math.abs(rounded).toFixed(1)}%`,
    tone: rounded > 0 ? "text-emerald-700" : "text-rose-700",
  };
}

/** Last calendar day of a month, as a date-only string (`2026-02` → `2026-02-28`). */
export function monthLastDay(year: number, month: number): string {
  const day = new Date(year, month, 0).getDate();
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
