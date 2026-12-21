/**
 * Shared password rules for the login form, registration, and password changes.
 *
 * `isBreachedPassword` compares the password against a small, bundled list of
 * the most common leaked passwords. It is deliberately offline — no password
 * or hash ever leaves the server — so it catches the obvious cases only. It is
 * never used to block a sign-in; a valid session is granted and the user is
 * prompted to change the password instead.
 */

export type PasswordRule = "length" | "bytes" | "uppercase" | "number" | "special";

export type PasswordValidation =
  | { ok: true }
  | { ok: false; reason: PasswordRule };

/** UTF-8 byte length of a password (bcrypt's 72-byte limit is measured in bytes). */
export function passwordByteLength(password: string): number {
  return new TextEncoder().encode(password).length;
}

/**
 * Validates a new password: 8–72 bytes, at least one uppercase letter, one
 * number, and one special character.
 */
export function validatePassword(password: unknown): PasswordValidation {
  if (typeof password !== "string" || password.length < 8) return { ok: false, reason: "length" };
  if (passwordByteLength(password) > 72) return { ok: false, reason: "bytes" };
  if (!/[A-Z]/.test(password)) return { ok: false, reason: "uppercase" };
  if (!/[0-9]/.test(password)) return { ok: false, reason: "number" };
  if (!/[^\p{L}\p{N}\s]/u.test(password)) return { ok: false, reason: "special" };
  return { ok: true };
}

/** The user-facing rule, identical on every form and API response. */
export function passwordRuleMessage(): string {
  return "Password must be 8-72 characters and include an uppercase letter, a number, and a special character";
}

export const BREACHED_PASSWORD_MESSAGE =
  "This password appears in known data-breach lists. Choose a different password.";

/**
 * Common leaked passwords (lower-cased, with the usual digit/symbol suffixes
 * applied at lookup time). Kept short on purpose: the list is a first line of
 * defence, not a substitute for a full breach database.
 */
const BREACHED_PASSWORDS = [
  "123456", "12345678", "123456789", "1234567890", "12345", "111111", "000000", "123123",
  "123321", "654321", "121212", "112233", "131313", "666666", "777777", "888888", "999999",
  "147258369", "987654321", "12341234",
  "password", "passw0rd", "password1", "password12", "password123", "password1234", "password1!",
  "pass", "pass1234", "passion", "pa55word", "p@ssword", "p@ssw0rd", "passwd", "passwort",
  "admin", "admin123", "admin1234", "administrator", "adminadmin", "admin1", "root", "root123",
  "toor", "sa", "sysadmin", "system", "default", "guest", "guest123", "test", "test123",
  "testing", "testtest", "demo", "demo123", "temp", "temp123", "changeme", "letmein", "welcome",
  "welcome1", "welcome123", "login", "login123", "secret", "secret123", "master", "master123",
  "qwerty", "qwerty123", "qwertyuiop", "qwerty1", "asdfgh", "asdfghjkl", "zxcvbn", "zxcvbnm",
  "1q2w3e4r", "1q2w3e4r5t", "qazwsx", "qazwsxedc", "zaq12wsx", "abc123", "abcd1234", "abcdef",
  "abcdefg", "abcdefgh", "iloveyou", "iloveyou1", "princess", "sunshine", "football", "baseball",
  "basketball", "superman", "batman", "monkey", "dragon", "shadow", "jordan", "michael",
  "freedom", "trustno1", "starwars", "whatever", "nothing", "letmein123", "hunter2", "mypassword",
  "mypass", "yourpassword", "temporary", "temporary1", "password!", "password1!", "p@ssword123",
  "loveyou", "love", "angel", "baby", "mango", "mustang", "soccer", "harley", "ranger", "buster",
  "samsung", "google", "facebook", "linkedin", "instagram", "twitter", "tiktok", "netflix",
  "hrdb", "hrdb123", "hrdblenards", "lenard", "lenard123", "hrdblenard123",
];

const BREACHED = new Set(BREACHED_PASSWORDS);
const LEET_VARIANTS = [
  ["a", "4"], ["a", "@"], ["e", "3"], ["i", "1"], ["i", "!"], ["o", "0"], ["s", "$"], ["s", "5"],
] as const;

/** Lower-cased core of a password without trailing digits/symbols ("password123!" → "password"). */
function passwordCore(password: string): string {
  const core = password
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[0-9!@$._-]+$/, "");
  // Keep digit-only passwords ("123456") intact; only shorten word-like cores.
  return /[a-z]/.test(core) && core.length >= 4 ? core : password.normalize("NFKC").toLowerCase();
}

/** Swaps the leetspeak characters back to letters ("p@ssw0rd" → "password"). */
function delLeet(value: string): string {
  return LEET_VARIANTS.reduce((current, [letter, symbol]) => current.split(symbol).join(letter), value);
}

/**
 * True when the password (ignoring case, trailing numbers/symbols, and common
 * 4/@/3/0 replacements) matches a bundled breached password.
 */
export function isBreachedPassword(password: unknown): boolean {
  if (typeof password !== "string" || !password) return false;
  const normalized = password.normalize("NFKC").toLowerCase();
  if (BREACHED.has(normalized)) return true;
  const core = passwordCore(normalized);
  return BREACHED.has(core) || BREACHED.has(delLeet(core)) || BREACHED.has(delLeet(normalized));
}
