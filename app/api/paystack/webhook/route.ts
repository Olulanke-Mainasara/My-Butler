import type { NextRequest } from "next/server";
import { PaystackError, verifyTransaction } from "@/lib/commerce/paystack";
import { verifyPaystackWebhook } from "@/lib/commerce/paystack-signature";
import { createServiceRoleClient } from "@/lib/supabase/service";

// POST /api/paystack/webhook
// 401 when the signature doesn't check out, 500 when our database call
// fails (Paystack retries: hourly for 10 hours in test mode; every 3
// minutes for 4 tries, then hourly for 72 hours, in live mode), 200
// otherwise. Logs carry the event name, a reference and the result only:
// never the payload or the customer.

const ok = () => new Response(null, { status: 200 });
const retry = () => new Response(null, { status: 500 });

type PaystackEvent = {
  event?: string;
  data?: { reference?: string; refund_reference?: string | null };
};

export async function POST(request: NextRequest) {
  const raw = await request.text();

  const genuine = verifyPaystackWebhook(
    raw,
    {
      paystackSignature: request.headers.get("paystack-signature"),
      xPaystackSignature: request.headers.get("x-paystack-signature"),
    },
    {
      webhookSecret: process.env.PAYSTACK_WEBHOOK_SECRET || undefined,
      secretKey: process.env.PAYSTACK_SECRET_KEY ?? "",
    },
  );
  if (!genuine) return new Response(null, { status: 401 });

  let payload: PaystackEvent;
  try {
    payload = JSON.parse(raw);
  } catch {
    return ok();
  }

  const event = payload.event ?? "unknown";

  if (event === "charge.success") {
    return chargeSuccess(payload.data?.reference);
  }

  if (event === "refund.processed" || event === "refund.failed") {
    // Refund events carry the reference Drape sent in data.reference
    // (data.refund_reference was null on real test-mode events, 2026-12-09,
    // despite Paystack's docs example).
    return refundSettled(event, payload.data?.reference ?? payload.data?.refund_reference);
  }

  console.info("paystack webhook: ignored", event);
  return ok();
}

async function chargeSuccess(reference: string | undefined) {
  if (!reference) return ok();

  // The event body is only a hint: the amount, currency and status come
  // from Paystack's API.
  let transaction: Awaited<ReturnType<typeof verifyTransaction>>;
  try {
    transaction = await verifyTransaction(reference);
  } catch (error) {
    if (error instanceof PaystackError && error.status === 404) {
      console.warn("paystack webhook: charge.success for unknown transaction", reference);
      return ok();
    }
    console.error("paystack webhook: verify failed", reference);
    return retry();
  }

  if (transaction.status !== "success") {
    console.warn("paystack webhook: charge.success not successful on verify", reference, transaction.status);
    return ok();
  }

  const { data: result, error } = await createServiceRoleClient().rpc("confirm_order_payment", {
    _reference: transaction.reference,
    _amount_kobo: transaction.amountKobo,
    _currency: transaction.currency,
    _paid_at: transaction.paidAt ?? new Date().toISOString(),
  });

  if (error) {
    console.error("paystack webhook: charge.success", reference, "failed", error.code);
    return retry();
  }

  console.info("paystack webhook: charge.success", reference, result);
  return ok();
}

async function refundSettled(
  event: "refund.processed" | "refund.failed",
  refundReference: string | null | undefined,
) {
  if (!refundReference) {
    console.warn("paystack webhook:", event, "without a refund reference");
    return ok();
  }

  const service = createServiceRoleClient();
  const { data: refund } = await service
    .from("refunds")
    .select("id, status")
    .eq("paystack_refund_id", refundReference)
    .maybeSingle();

  if (!refund) {
    console.warn("paystack webhook:", event, "for unknown refund", refundReference);
    return ok();
  }

  const status = event === "refund.processed" ? "refunded" : "failed";
  const { error } = await service.rpc("set_refund_status", {
    _refund_id: refund.id,
    _status: status,
  });

  if (error) {
    // Still waiting for the approve route to mark it processing: try again
    // later. Any other refused move (e.g. failed after refunded) is logged.
    if (error.message === "INVALID_TRANSITION" && refund.status !== "to_approve") {
      console.warn("paystack webhook:", event, refundReference, "ignored, refund is", refund.status);
      return ok();
    }
    console.error("paystack webhook:", event, refundReference, "failed", error.message);
    return retry();
  }

  console.info("paystack webhook:", event, refundReference, status);
  return ok();
}
