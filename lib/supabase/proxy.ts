import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { ROLE_CUSTOMER, ROLE_BRAND, getUserRole } from "@/lib/auth/roles";

// /auth pages a signed-in user still needs, exempt from the role redirects:
// - /auth/confirm signs people in from their confirmation email;
// - /auth/email-verified is where it sends customers afterwards;
// - /auth/forgot-password shows signed-in users the change-password form
//   (including right after they follow a reset link while still logged in).
const AUTH_PAGES_FOR_SIGNED_IN_USERS = [
  "/auth/confirm",
  "/auth/email-verified",
  "/auth/forgot-password",
];

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const url = request.nextUrl.clone();

  // API routes answer for themselves (401/403 from lib/auth/route-guards),
  // and Paystack's webhook has no session at all. Redirecting them would
  // turn a JSON call into an HTML page. The session refresh above still runs.
  if (url.pathname.startsWith("/api/")) {
    return supabaseResponse;
  }

  // The PWA's manifest and offline page are the same for everyone. Sending a
  // brand account to /brand-dashboard here would break installing the app and
  // make the service worker save the dashboard as its offline page.
  if (url.pathname === "/manifest.webmanifest" || url.pathname === "/offline") {
    return supabaseResponse;
  }

  if (!user) {
    if (
      url.pathname.startsWith("/profile") ||
      url.pathname.startsWith("/brand-dashboard") ||
      url.pathname.startsWith("/admin")
    ) {
      url.pathname = "/auth/login";
      return NextResponse.redirect(url);
    }
  } else {
    if (url.pathname.startsWith("/admin")) {
      const { data: adminRow } = await supabase
        .from("admins")
        .select("id")
        .eq("id", user.id)
        .maybeSingle();

      if (!adminRow) {
        url.pathname = "/";
        return NextResponse.redirect(url);
      }

      return supabaseResponse;
    }

    if (AUTH_PAGES_FOR_SIGNED_IN_USERS.some((path) => url.pathname.startsWith(path))) {
      return supabaseResponse;
    }

    const role_id = getUserRole(user);

    if (
      (role_id === ROLE_CUSTOMER && url.pathname.startsWith("/auth")) ||
      (role_id === ROLE_CUSTOMER && url.pathname.startsWith("/brand-dashboard"))
    ) {
      url.pathname = "/profile";
      return NextResponse.redirect(url);
    }

    if (role_id === ROLE_BRAND && !url.pathname.startsWith("/brand-dashboard")) {
      url.pathname = "/brand-dashboard";
      return NextResponse.redirect(url);
    }
  }

  return supabaseResponse;
}
