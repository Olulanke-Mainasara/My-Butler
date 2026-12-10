import type { User } from "@supabase/supabase-js";

// Mirrors the `role_id` values stored on Supabase auth users. Centralized so
// role checks aren't scattered as magic numbers across middleware,
// providers, and hooks.
export const ROLE_CUSTOMER = 2;
export const ROLE_BRAND = 4;

export type RoleId = typeof ROLE_CUSTOMER | typeof ROLE_BRAND;

/**
 * Resolves a signed-in user's role. Always use this instead of reading
 * `user_metadata.role_id` directly.
 *
 * - `app_metadata.role_id` wins when present, since only the server can
 *   write it.
 * - `user_metadata.role_id` is what the email signup form sends.
 * - OAuth signups (Google) carry neither. `handle_new_user()` creates a
 *   customer row for every signup that isn't a brand, so a missing role
 *   means customer.
 */
export function getUserRole(user: User | null | undefined): RoleId | null {
  if (!user) return null;

  const role = Number(
    user.app_metadata?.role_id ?? user.user_metadata?.role_id,
  );

  return role === ROLE_BRAND ? ROLE_BRAND : ROLE_CUSTOMER;
}
