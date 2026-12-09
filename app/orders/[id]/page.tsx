"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { Link } from "next-view-transitions";
import { getBrandsByIds, getOrder } from "@/lib/fetches";
import { Icons } from "@/components/Custom-UI/icons";
import { Badge } from "@/components/Shad-UI/badge";
import { Button } from "@/components/Shad-UI/button";
import { LINE_STATUS_LABEL, REFUND_STATUS_LABEL } from "@/lib/orders";
import { convertRawPriceToReadablePrice } from "@/lib/utils";

const CONFIRM_POLL_MS = 3_000;
const CONFIRM_WAIT_MS = 30_000;

function Loading() {
  return (
    <div className="flex items-center justify-center min-h-screen gap-2">
      <Icons.spinner className="w-6 h-6 animate-spin" /> Loading
    </div>
  );
}

export default function OrderPage() {
  return (
    <Suspense fallback={<Loading />}>
      <OrderView />
    </Suspense>
  );
}

function OrderView() {
  const pathname = usePathname();
  const orderId = pathname.split("/").pop() || "";
  const checkout = useSearchParams().get("checkout");
  const [waitedLong, setWaitedLong] = useState(false);

  const { data: order, isError, refetch } = useQuery(getOrder(orderId), {
    enabled: !!orderId,
  });

  const brandIds = [...new Set((order?.order_items ?? []).map((item) => item.brand_id))];
  const { data: brands } = useQuery(getBrandsByIds(brandIds), {
    enabled: brandIds.length > 0,
  });

  // Back from Paystack but not paid yet: the webhook (or the callback) is
  // usually seconds away, so check again every few seconds for a while.
  const awaitingPayment = checkout === "success" && order?.status === "pending";
  useEffect(() => {
    if (!awaitingPayment) return;
    const poll = setInterval(() => void refetch(), CONFIRM_POLL_MS);
    const stop = setTimeout(() => {
      clearInterval(poll);
      setWaitedLong(true);
    }, CONFIRM_WAIT_MS);
    return () => {
      clearInterval(poll);
      clearTimeout(stop);
    };
  }, [awaitingPayment, refetch]);

  // isError has to be checked before !order: a failed query leaves order
  // undefined, so checking !order first made this branch unreachable.
  if (!orderId || isError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <p className="text-2xl">Order not found</p>
        <Link href="/orders">
          <Button>Your orders</Button>
        </Link>
      </div>
    );
  }

  if (!order) return <Loading />;

  const items = order.order_items ?? [];
  const refunds = order.refunds ?? [];
  const deliveryByBrand = (order.delivery_by_brand ?? {}) as Record<string, number>;
  const brandName = new Map((brands ?? []).map((b) => [b.id, b.name]));
  const subtotal =
    order.subtotal_amount ?? items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);

  return (
    <div className="pt-24 px-4 md:px-5 pb-10 max-w-[--breakpoint-md] mx-auto space-y-6">
      <StatusBanner
        status={order.status}
        checkout={checkout}
        waitedLong={waitedLong}
        orderNumber={order.id.slice(0, 8).toUpperCase()}
      />

      {brandIds.map((brandId) => {
        const lines = items.filter((item) => item.brand_id === brandId);
        const delivery = Number(deliveryByBrand[brandId] ?? 0);
        return (
          <section key={brandId} className="rounded-xl border">
            <h2 className="px-4 pt-4 text-lg font-medium">{brandName.get(brandId) ?? "Brand"}</h2>
            <ul className="divide-y">
              {lines.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-4 p-4">
                  <div className="min-w-0 space-y-1">
                    <p>{item.product_name}</p>
                    <p className="text-sm opacity-70">
                      {item.variant_label ? `${item.variant_label} · ` : ""}Qty {item.quantity}
                    </p>
                    {order.status === "paid" && (
                      <Badge variant="outline">{LINE_STATUS_LABEL[item.status] ?? item.status}</Badge>
                    )}
                  </div>
                  <p className="shrink-0">
                    {convertRawPriceToReadablePrice(item.unit_price * item.quantity)}
                  </p>
                </li>
              ))}
              <li className="flex justify-between px-4 py-3 text-sm">
                <span className="opacity-70">Delivery</span>
                <span>{delivery === 0 ? "Free" : convertRawPriceToReadablePrice(delivery)}</span>
              </li>
            </ul>
          </section>
        );
      })}

      <dl className="space-y-2 px-1">
        <div className="flex justify-between">
          <dt className="opacity-70">Subtotal</dt>
          <dd>{convertRawPriceToReadablePrice(subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="opacity-70">Delivery</dt>
          <dd>{convertRawPriceToReadablePrice(order.delivery_amount ?? 0)}</dd>
        </div>
        <div className="flex justify-between text-xl font-semibold">
          <dt>Total</dt>
          <dd>{convertRawPriceToReadablePrice(order.total_amount)}</dd>
        </div>
      </dl>

      {refunds.length > 0 && (
        <section className="rounded-xl border p-4 space-y-3">
          <h2 className="text-lg font-medium">Refunds</h2>
          <ul className="space-y-2">
            {refunds.map((refund) => (
              <li key={refund.id} className="flex justify-between gap-4">
                <span>{REFUND_STATUS_LABEL[refund.status] ?? refund.status}</span>
                <span>{convertRawPriceToReadablePrice(refund.amount)}</span>
              </li>
            ))}
          </ul>
          <p className="text-sm opacity-70">
            A refund can take up to 10 business days to reach your account after it&apos;s sent.
          </p>
        </section>
      )}

      <div className="flex justify-center gap-3">
        <Link href="/orders">
          <Button variant="outline">Your orders</Button>
        </Link>
        <Link href="/shop">
          <Button>Continue shopping</Button>
        </Link>
      </div>
    </div>
  );
}

function StatusBanner({
  status,
  checkout,
  waitedLong,
  orderNumber,
}: {
  status: string;
  checkout: string | null;
  waitedLong: boolean;
  orderNumber: string;
}) {
  let icon = <Clock className="size-12 text-yellow-500" />;
  let title = "Order pending";
  let body = "This order hasn't been paid for yet.";

  if (status === "paid") {
    icon = <CheckCircle2 className="size-12 text-green-600" />;
    title = "Order confirmed";
    body =
      checkout === "earlier"
        ? "Your earlier payment went through, so here's that order. Anything you added to your cart since is still there."
        : "Thanks for your order. We'll let you know as each item ships.";
  } else if (status === "abandoned") {
    icon = <XCircle className="size-12 opacity-60" />;
    title = "Checkout not completed";
    body = "This checkout was replaced by a newer one before it was paid.";
  } else if (checkout === "success") {
    title = waitedLong ? "Payment still confirming" : "Confirming your payment";
    body = waitedLong
      ? "We're confirming your payment. This can take a minute."
      : "Paystack is letting us know your payment went through.";
    if (!waitedLong) icon = <Icons.spinner className="size-12 animate-spin" />;
  }

  return (
    <div className="flex flex-col items-center text-center gap-2">
      {icon}
      <h1 className="text-3xl md:text-4xl">{title}</h1>
      <p className="opacity-70">Order #{orderNumber}</p>
      <p className="max-w-md opacity-70">{body}</p>
    </div>
  );
}
