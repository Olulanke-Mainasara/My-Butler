import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { Database } from "@/types/database.types";

/**
 * A Supabase client that bypasses RLS, for server routes only. Uses the
 * secret key (sb_secret_...), which replaces the legacy service_role key;
 * Supabase refuses secret keys sent from a browser.
 */
export function createServiceRoleClient() {
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!secretKey) {
    throw new Error(
      "SUPABASE_SECRET_KEY is not set - required for server-only operations that must bypass RLS.",
    );
  }

  return createSupabaseClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
