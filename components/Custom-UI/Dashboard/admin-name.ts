/** What the dashboard calls an admin: their name, else their email's first part. */
export function adminDisplayName(
  admin: { full_name: string | null; email: string | null } | null | undefined,
  fallbackEmail?: string,
) {
  return admin?.full_name?.trim() || (admin?.email ?? fallbackEmail ?? "Admin").split("@")[0];
}
