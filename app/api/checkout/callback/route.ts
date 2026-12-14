import { NextResponse, type NextRequest } from "next/server";
import { PaystackError, verifyTransaction } from "@/lib/commerce/paystack";
import { createServiceRoleClient } from "@/lib/supabase/service";

// GET /api/checkout/callback?reference=...
// Where Paystack sends the customer after paying. The payment is checked
// with Paystack, never taken from the URL, and confirmed here so the order
// shows as paid even if the webhook is late. The webhook does the same, and
// confirm_order_payment makes whichever comes second a no-op.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const reference = searchParams.get("reference") ?? searchParams.get("trxref");
  // Back to checkout's payment step, which keeps the delivery details the
  // customer entered for this browser session.
  const toCart = NextResponse.redirect(new URL("/checkout?payment=incomplete", origin));

  if (!reference) return toCart;

  const service = createServiceRoleClient();
  const { data: order } = await service
    .from("orders")
    .select("id")
    .eq("paystack_reference", reference)
    .maybeSingle();

  if (!order) return toCart;

  const toOrder = NextResponse.redirect(
    new URL(`/orders/${order.id}?checkout=success`, origin),
  );

  let transaction: Awaited<ReturnType<typeof verifyTransaction>>;
  try {
    transaction = await verifyTransaction(reference);
  } catch (error) {
    // Paystack couldn't be asked. The order page waits for the webhook.
    console.error(
      "checkout callback: verify failed",
      order.id,
      error instanceof PaystackError ? error.status : "network",
    );
    return toOrder;
  }

  if (transaction.status !== "success") return toCart;

  const { data: result, error } = await service.rpc("confirm_order_payment", {
    _reference: transaction.reference,
    _amount_kobo: transaction.amountKobo,
    _currency: transaction.currency,
    _paid_at: transaction.paidAt ?? new Date().toISOString(),
  });

  if (error) {
    console.error("checkout callback: confirm failed", order.id, error.code);
  } else {
    console.info("checkout callback: confirmed", order.id, result);
  }

  return toOrder;
}
