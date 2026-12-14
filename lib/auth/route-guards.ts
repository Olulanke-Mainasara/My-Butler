import "server-only";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { ROLE_BRAND, ROLE_CUSTOMER, getUserRole } from "@/lib/auth/roles";

// Guards for route handlers. Each returns the signed-in user and a
// cookie-bound Supabase client, or a JSON Response (401 when signed out, 403
// for the wrong kind of account) for the route to return as is.

type ServerClient = Awaited<ReturnType<typeof createClient>>;
export type Guarded = { user: User; supabase: ServerClient };

function deny(status: 401 | 403): Response {
  return Response.json(
    { error: status === 401 ? "Sign in to continue." : "Your account can't do that." },
    { status },
  );
}

async function signedIn(): Promise<Guarded | Response> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return user ? { user, supabase } : deny(401);
}

export async function requireCustomer(): Promise<Guarded | Response> {
  const result = await signedIn();
  if (result instanceof Response) return result;
  return getUserRole(result.user) === ROLE_CUSTOMER ? result : deny(403);
}

export async function requireBrand(): Promise<Guarded | Response> {
  const result = await signedIn();
  if (result instanceof Response) return result;
  return getUserRole(result.user) === ROLE_BRAND ? result : deny(403);
}

export async function requireAdmin(): Promise<Guarded | Response> {
  const result = await signedIn();
  if (result instanceof Response) return result;

  // The same check lib/supabase/proxy.ts makes for /admin pages.
  const { data: adminRow } = await result.supabase
    .from("admins")
    .select("id")
    .eq("id", result.user.id)
    .maybeSingle();

  return adminRow ? result : deny(403);
}
