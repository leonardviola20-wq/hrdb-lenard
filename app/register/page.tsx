import { redirect } from "next/navigation";

/**
 * Legacy auth screen. Sign-in and registration both live on `/login` (one
 * form, one breach-password prompt), so this route only forwards visitors,
 * keeping old bookmarks working.
 */
export default function RegisterPage() {
  redirect("/login");
}
