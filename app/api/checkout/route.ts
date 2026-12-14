import type { NextRequest } from "next/server";
import { requireCustomer } from "@/lib/auth/route-guards";
import {
  CHECKOUT_FALLBACK_MESSAGE,
  checkoutErrorMessage,
  shippingAddressSchema,
} from "@/lib/commerce/checkout";
import {
  PaystackError,
  initializeTransaction,
  verifyTransaction,
  type PaystackSplit,
} from "@/lib/commerce/paystack";
import { createServiceRoleClient } from "@/lib/supabase/service";

type CheckoutPayload = {
  order_id: string;
  reference: string;
  total_kobo: number;
  email: string;
  split: PaystackSplit;
};

// POST /api/checkout { address } -> { url } | { redirect } | 4xx/5xx { error }
// Every price, total and split comes from create_checkout_order on the
// server; the browser only sends where to deliver.
export async function POST(request: NextRequest) {
  const guard = await requireCustomer();
  if (guard instanceof Response) return guard;
  const customerId = guard.user.id;

  const body = await request.json().catch(() => null);
  const parsed = shippingAddressSchema.safeParse(body?.address);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Check your delivery details." },
      { status: 400 },
    );
  }

  const service = createServiceRoleClient();

  // 1. An earlier checkout the customer didn't come back from. If Paystack
  //    took the money after all, confirm it and send them to that order.
  //    Otherwise retire it, so a late payment on it gets flagged for review.
  const { data: unfinished } = await service
    .from("orders")
    .select("id, paystack_reference")
    .eq("customer_id", customerId)
    .eq("status", "pending")
    .is("review_reason", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (unfinished?.paystack_reference) {
    let paid: Awaited<ReturnType<typeof verifyTransaction>> | null = null;
    try {
      const transaction = await verifyTransaction(unfinished.paystack_reference);
      if (transaction.status === "success") paid = transaction;
    } catch (error) {
      // A reference Paystack never saw (initialize failed) isn't paid.
      if (!(error instanceof PaystackError && error.status === 404)) {
        console.error("checkout: verifying unfinished order failed", unfinished.id);
        return Response.json({ error: CHECKOUT_FALLBACK_MESSAGE }, { status: 502 });
      }
    }

    if (paid) {
      const { data: result, error } = await service.rpc("confirm_order_payment", {
        _reference: paid.reference,
        _amount_kobo: paid.amountKobo,
        _currency: paid.currency,
        _paid_at: paid.paidAt ?? new Date().toISOString(),
      });
      if (error) {
        console.error("checkout: confirming earlier payment failed", unfinished.id, error.code);
        return Response.json({ error: CHECKOUT_FALLBACK_MESSAGE }, { status: 500 });
      }
      console.info("checkout: earlier payment confirmed", unfinished.id, result);
      if (result === "paid" || result === "already_paid") {
        return Response.json({ redirect: `/orders/${unfinished.id}?checkout=earlier` });
      }
    } else {
      const { error } = await service.rpc("abandon_order", { _order_id: unfinished.id });
      // create_checkout_order retires it too, so carry on.
      if (error) console.error("checkout: abandoning unfinished order failed", unfinished.id, error.code);
    }
  }

  // 2. A new pending order from the current cart, priced on the server.
  const { data, error: orderError } = await service.rpc("create_checkout_order", {
    _customer_id: customerId,
    _address: parsed.data,
  });

  if (orderError || !data) {
    return Response.json(
      { error: checkoutErrorMessage(orderError?.message ?? "") },
      { status: 409 },
    );
  }

  const order = data as unknown as CheckoutPayload;

  // 3. Paystack's hosted payment page. The callback is on whatever host this
  //    request came to: NEXT_PUBLIC_SITE_URL points at production even in
  //    local dev, and test payments must come back here.
  try {
    const { authorizationUrl } = await initializeTransaction({
      email: order.email,
      amountKobo: order.total_kobo,
      reference: order.reference,
      callbackUrl: new URL("/api/checkout/callback", request.nextUrl.origin).toString(),
      split: order.split,
      metadata: { order_id: order.order_id },
    });
    return Response.json({ url: authorizationUrl });
  } catch (error) {
    console.error(
      "checkout: paystack initialize failed",
      order.order_id,
      error instanceof PaystackError ? `${error.status} ${error.paystackMessage}` : "network",
    );
    const { error: abandonError } = await service.rpc("abandon_order", { _order_id: order.order_id });
    if (abandonError) {
      console.error("checkout: abandoning order after failed initialize failed", order.order_id, abandonError.code);
    }
    return Response.json({ error: CHECKOUT_FALLBACK_MESSAGE }, { status: 502 });
  }
}
