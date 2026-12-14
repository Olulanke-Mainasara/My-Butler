import { type EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ROLE_BRAND, getUserRole } from "@/lib/auth/roles";

/**
 * Where signup confirmation emails send people (see getEmailConfirmRedirect).
 *
 * The session is created here, on the server, before any page or the proxy
 * runs. Previously the browser swapped the link's code for a session after
 * the page had loaded, so the proxy saw a signed-out visitor first: brands
 * were bounced to the login page and sat there looking logged out.
 *
 * Handles both link styles:
 * - `?code=`: the default email template. Only works in the browser the
 *   person signed up in, because it needs the code verifier saved there.
 * - `?token_hash=&type=`: works on any device, once the "Confirm signup"
 *   email template links to
 *   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  // Never carry the one-time code or token into the next URL.
  const redirectTo = request.nextUrl.clone();
  redirectTo.search = "";

  // Supabase sends people back with error params instead of a code when
  // the link has expired or was already used.
  const linkError = searchParams.get("error_code") ?? searchParams.get("error");
  if (linkError) {
    redirectTo.pathname = "/auth/verify-email";
    redirectTo.searchParams.set("error", linkError);
    return NextResponse.redirect(redirectTo);
  }

  const supabase = await createClient();

  if (tokenHash && type) {
    const { data, error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });

    if (error) {
      // The token itself was rejected (expired or used), so the email is
      // still unconfirmed: offer a fresh link.
      redirectTo.pathname = "/auth/verify-email";
      redirectTo.searchParams.set("error", error.code ?? "link_invalid");
      return NextResponse.redirect(redirectTo);
    }

    redirectTo.pathname = destinationFor(data.user);
    return NextResponse.redirect(redirectTo);
  }

  if (code) {
    // Newer auth-js can tag each sign-in attempt with a flow id in the link
    // (`sb_flow_id`) to find its matching verifier. Pass it through when
    // present; without it, auth-js uses the most recent verifier.
    const flowId = searchParams.get("sb_flow_id");
    const { data, error } = await supabase.auth.exchangeCodeForSession(
      code,
      flowId ? { flowId } : undefined,
    );

    if (error) {
      // Supabase only adds a code after it has confirmed the email, so the
      // email *is* confirmed; the session just couldn't be created here
      // (link opened in another browser or device, or clicked twice).
      redirectTo.pathname = "/auth/login";
      redirectTo.searchParams.set("confirmed", "1");
      return NextResponse.redirect(redirectTo);
    }

    redirectTo.pathname = destinationFor(data.user);
    return NextResponse.redirect(redirectTo);
  }

  redirectTo.pathname = "/auth/verify-email";
  redirectTo.searchParams.set("error", "link_invalid");
  return NextResponse.redirect(redirectTo);
}

function destinationFor(user: Parameters<typeof getUserRole>[0]) {
  return getUserRole(user) === ROLE_BRAND
    ? "/brand-dashboard"
    : "/auth/email-verified";
}
