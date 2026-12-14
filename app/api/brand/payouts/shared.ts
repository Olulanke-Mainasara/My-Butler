import "server-only";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { PaystackError, resolveAccount } from "@/lib/commerce/paystack";
import { type PayoutAccount, payoutAccountSchema } from "@/lib/forms/schemas";

// Shared by the payout routes: both look an account up on Paystack, and
// Paystack limits lookups, so they share one budget per brand.
const RESOLVE_LIMIT = { limit: 10, windowMs: 10 * 60 * 1000 };

export async function readPayoutAccount(
  request: Request,
): Promise<PayoutAccount | Response> {
  const body = await request.json().catch(() => null);
  const parsed = payoutAccountSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Check the bank and account number." },
      { status: 400 },
    );
  }

  return parsed.data;
}

export function limitLookups(userId: string): Response | null {
  const limit = checkRateLimit(`payout-resolve:${userId}`, RESOLVE_LIMIT);
  if (limit.allowed) return null;

  return Response.json(
    { error: "Too many account checks. Try again in a few minutes." },
    { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
  );
}

/** Paystack's account name, or a 422/502 Response the route returns as is. */
export async function lookUpAccount(
  account: PayoutAccount,
): Promise<{ accountName: string } | Response> {
  try {
    return await resolveAccount(account.accountNumber, account.bankCode);
  } catch (error) {
    if (error instanceof PaystackError && error.status === 429) {
      console.warn("payout account lookup rate-limited", error.paystackMessage);
      return Response.json(
        { error: "Paystack is limiting account checks right now. Try again later." },
        { status: 429 },
      );
    }

    if (error instanceof PaystackError && error.status < 500) {
      console.warn("payout account lookup refused", error.status, error.paystackMessage);
      return Response.json(
        { error: "We couldn't find that account. Check the number and the bank." },
        { status: 422 },
      );
    }

    console.error(
      "payout account lookup failed",
      error instanceof PaystackError ? error.status : "network",
    );
    return Response.json(
      { error: "We couldn't reach Paystack. Try again in a moment." },
      { status: 502 },
    );
  }
}
