import type { AuthError } from "@supabase/supabase-js";

// Plain-language versions of the auth errors people actually run into while
// signing up, confirming their email, or logging in. Anything not listed
// falls back to Supabase's own message.
const AUTH_ERROR_MESSAGES: Record<string, string> = {
  over_email_send_rate_limit:
    "Too many emails have been sent recently. Please wait a few minutes and try again.",
  over_request_rate_limit:
    "Too many attempts. Please wait a minute and try again.",
  // Supabase's built-in email sender only delivers to the project's team
  // until custom SMTP is set up, so every other address fails with this.
  email_address_not_authorized:
    "We couldn't send an email to that address right now. Please try again later.",
  weak_password:
    "That password is too weak. Try a longer one with a mix of letters, numbers, and symbols.",
  invalid_credentials: "That email and password don't match.",
  email_not_confirmed:
    "Please confirm your email before logging in. Check your inbox for the link we sent.",
  user_already_exists:
    "An account with this email already exists. Try logging in instead.",
  email_exists:
    "An account with this email already exists. Try logging in instead.",
};

export function getAuthErrorMessage(
  error: Pick<AuthError, "message" | "code">,
): string {
  return (error.code && AUTH_ERROR_MESSAGES[error.code]) || error.message;
}
