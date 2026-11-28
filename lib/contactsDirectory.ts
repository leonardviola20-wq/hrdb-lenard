/**
 * Pure helpers for the contacts page.
 *
 * The directory search and the multi-phone serialisation previously lived inline in the
 * page, so neither had coverage despite deciding what a user sees and what gets saved.
 */

export type DirectoryContact = {
  id: number;
  employeeId: number | null;
  employee: { id: number; firstName: string; lastName: string } | null;
  companyName: string;
  contactName: string;
  category: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  services: string | null;
  branch: string | null;
  photoUrl?: string | null;
};

export const PRIMARY_CONTACT_CATEGORIES = [
  "Food & Beverages",
  "Kitchen Supplies",
  "Repairs and Maintenance",
  "Services & Safety",
  "Internal Team",
  "Employee Contact",
] as const;

/** Case-insensitive search across every user-visible field, combined with the category filter. */
export function filterContacts(
  contacts: DirectoryContact[],
  query: string,
  selectedCategory: string,
): DirectoryContact[] {
  const search = query.trim().toLowerCase();
  return contacts.filter((contact) => {
    if (selectedCategory && contact.category !== selectedCategory) return false;
    if (!search) return true;
    const haystack = [
      contact.companyName,
      contact.contactName,
      contact.services,
      contact.email,
      contact.phone,
      contact.address,
      contact.branch,
      contact.employee ? `${contact.employee.firstName} ${contact.employee.lastName}` : "",
    ];
    return haystack.some((value) => (value || "").toLowerCase().includes(search));
  });
}

/** Joins the edited phone inputs into the stored comma-separated value (or null when empty). */
export function serializePhones(phones: string[]): string | null {
  return phones.map((phone) => phone.trim()).filter(Boolean).join(", ") || null;
}

/** Splits a stored phone value back into editable inputs, always yielding at least one field. */
export function parsePhones(value: string | null): string[] {
  if (!value) return [""];
  const parts = value.split(",").map((part) => part.trim()).filter(Boolean);
  return parts.length > 0 ? parts : [""];
}

/** Up to two initials for the contact avatar, or "?" when there is no name. */
export function contactInitials(contactName: string): string {
  return (
    contactName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?"
  );
}

/** Categories not in the primary list, alphabetised, for the "other" group. */
export function secondaryCategories(categories: string[]): string[] {
  return categories
    .filter((item) => !PRIMARY_CONTACT_CATEGORIES.includes(item as (typeof PRIMARY_CONTACT_CATEGORIES)[number]))
    .sort((a, b) => a.localeCompare(b));
}
