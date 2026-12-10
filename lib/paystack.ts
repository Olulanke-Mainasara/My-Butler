import "server-only";

// Paystack REST API through plain fetch. Amounts are in kobo. Facts behind
// these calls are in plan/2026-12-09-paystack-checkout-design.md ("Paystack
// facts this design relies on").

const API = "https://api.paystack.co";
const TIMEOUT_MS = 15_000;
const BANK_LIST_SECONDS = 86_400;

export class PaystackError extends Error {
  status: number;
  paystackMessage: string;

  constructor(status: number, paystackMessage: string) {
    super(`Paystack ${status}: ${paystackMessage}`);
    this.name = "PaystackError";
    this.status = status;
    this.paystackMessage = paystackMessage;
  }
}

export type PaystackSplit = {
  type: "flat";
  currency: "NGN";
  bearer_type: "account";
  subaccounts: { subaccount: string; share: number }[];
};

type Envelope<T> = { status: boolean; message: string; data: T; meta?: { next?: string | null } };

function secretKey() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) {
    throw new Error("PAYSTACK_SECRET_KEY is not set - required to call Paystack.");
  }
  return key;
}

async function paystack<T>(
  path: string,
  init: { method?: "GET" | "POST" | "PUT"; body?: unknown; revalidate?: number } = {},
): Promise<Envelope<T>> {
  const { method = "GET", body, revalidate } = init;

  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${secretKey()}`,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    ...(revalidate === undefined ? { cache: "no-store" as const } : { next: { revalidate } }),
  });

  let json: Envelope<T> | null = null;
  try {
    json = (await response.json()) as Envelope<T>;
  } catch {
    // Not JSON: handled below.
  }

  if (!response.ok || !json || json.status !== true) {
    throw new PaystackError(response.status, json?.message ?? response.statusText);
  }

  return json;
}

/** Starts a payment on Paystack's hosted page, split between brands. */
export async function initializeTransaction(input: {
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl: string;
  split: PaystackSplit;
  metadata: { order_id: string };
}): Promise<{ authorizationUrl: string; reference: string }> {
  const { data } = await paystack<{ authorization_url: string; reference: string }>(
    "/transaction/initialize",
    {
      method: "POST",
      body: {
        email: input.email,
        amount: input.amountKobo,
        currency: "NGN",
        reference: input.reference,
        callback_url: input.callbackUrl,
        split: input.split,
        metadata: input.metadata,
      },
    },
  );

  return { authorizationUrl: data.authorization_url, reference: data.reference };
}

/**
 * The transaction as Paystack sees it. `status` is "success" once paid. An
 * unknown reference throws a PaystackError with status 404.
 */
export async function verifyTransaction(reference: string): Promise<{
  status: string;
  amountKobo: number;
  currency: string;
  paidAt: string | null;
  reference: string;
}> {
  const { data } = await paystack<{
    status: string;
    amount: number;
    currency: string;
    paid_at: string | null;
    reference: string;
  }>(`/transaction/verify/${encodeURIComponent(reference)}`);

  return {
    status: data.status,
    amountKobo: data.amount,
    currency: data.currency,
    paidAt: data.paid_at,
    reference: data.reference,
  };
}

/** Active Nigerian banks, by name. Cached for a day. */
export async function listBanks(): Promise<{ name: string; code: string }[]> {
  const banks = new Map<string, string>();
  let cursor: string | null | undefined = null;

  // Paystack pages this list with a cursor (99 banks a page on 2026-12-09).
  for (let page = 0; page < 10; page++) {
    const query = new URLSearchParams({
      country: "nigeria",
      currency: "NGN",
      perPage: "100",
      use_cursor: "true",
    });
    if (cursor) query.set("next", cursor);

    const { data, meta } = await paystack<{ name: string; code: string; active: boolean }[]>(
      `/bank?${query}`,
      { revalidate: BANK_LIST_SECONDS },
    );

    for (const bank of data) {
      if (bank.active && !banks.has(bank.code)) banks.set(bank.code, bank.name);
    }

    cursor = meta?.next;
    if (!cursor) break;
  }

  return [...banks]
    .map(([code, name]) => ({ name, code }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The account holder's name for a bank account. */
export async function resolveAccount(
  accountNumber: string,
  bankCode: string,
): Promise<{ accountName: string }> {
  const query = new URLSearchParams({ account_number: accountNumber, bank_code: bankCode });
  const { data } = await paystack<{ account_name: string }>(`/bank/resolve?${query}`);
  return { accountName: data.account_name };
}

type SubaccountInput = {
  businessName: string;
  bankCode: string;
  accountNumber: string;
  percentageCharge: number;
};

function subaccountBody(input: SubaccountInput) {
  return {
    business_name: input.businessName,
    settlement_bank: input.bankCode,
    account_number: input.accountNumber,
    percentage_charge: input.percentageCharge,
  };
}

/** Creates the subaccount a brand's split shares settle into. */
export async function createSubaccount(input: SubaccountInput): Promise<{ subaccountCode: string }> {
  const { data } = await paystack<{ subaccount_code: string }>("/subaccount", {
    method: "POST",
    body: subaccountBody(input),
  });
  return { subaccountCode: data.subaccount_code };
}

/** Points an existing subaccount at a new bank account. */
export async function updateSubaccount(code: string, input: SubaccountInput): Promise<void> {
  await paystack(`/subaccount/${encodeURIComponent(code)}`, {
    method: "PUT",
    body: subaccountBody(input),
  });
}

/**
 * Refunds part or all of a paid transaction. `refundReference` (our
 * refunds.id) is sent as Paystack's refund reference: refund webhooks echo
 * it as data.refund_reference, and reusing it can't create a second refund.
 * If it already exists (409), the existing refund is returned.
 */
export async function createRefund(input: {
  reference: string;
  amountKobo: number;
  refundReference: string;
}): Promise<{ refundId: string; status: string }> {
  try {
    const { data } = await paystack<{ reference?: string | null; status: string }>("/refund", {
      method: "POST",
      body: {
        transaction: input.reference,
        amount: input.amountKobo,
        reference: input.refundReference,
      },
    });
    return { refundId: data.reference ?? input.refundReference, status: data.status };
  } catch (error) {
    if (!(error instanceof PaystackError) || error.status !== 409) throw error;

    const query = new URLSearchParams({ reference: input.refundReference });
    const { data } = await paystack<{ reference?: string | null; status: string }[]>(
      `/refund?${query}`,
    );
    const existing = data[0];
    if (!existing) throw error;
    return { refundId: existing.reference ?? input.refundReference, status: existing.status };
  }
}
