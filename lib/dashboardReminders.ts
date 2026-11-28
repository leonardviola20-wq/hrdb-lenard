/**
 * Pure helpers for the dashboard reminders panel.
 *
 * The birthday countdown and initials were inlined in the dashboard JSX, which meant the
 * wording rules ("Today", "In 3d", "In 2w") had no coverage at all.
 */

export type BirthdayReminder = {
  firstName: string;
  lastName: string;
  photoUrl: string | null;
  birthDate: string;
  daysUntil: number;
  date: string;
};

/** First word of a name, falling back to the whole (possibly empty) string. */
export function firstNameOnly(firstName: string): string {
  return firstName.trim().split(/\s+/)[0] || firstName;
}

/** Up to two initials for an avatar placeholder. Safe for empty names. */
export function nameInitials(firstName: string, lastName: string): string {
  return `${firstName.trim()[0] || ""}${lastName.trim()[0] || ""}`.toUpperCase();
}

/** "Today", "In 3d", or whole weeks once the wait reaches a week. */
export function birthdayCountdown(daysUntil: number): string {
  if (daysUntil === 0) return "Today";
  if (daysUntil >= 7) return `In ${Math.ceil(daysUntil / 7)}w`;
  return `In ${daysUntil}d`;
}

/** Birth date shown on the reminder card, e.g. "Jan 05". */
export function formatBirthDate(birthDate: string): string {
  return new Date(birthDate).toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    timeZone: "UTC",
  });
}

/** Pluralised reminder count. */
export function birthdayCountLabel(count: number): string {
  return `${count} upcoming ${count === 1 ? "birthday" : "birthdays"}`;
}
