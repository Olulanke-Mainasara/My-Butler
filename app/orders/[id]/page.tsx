"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { motion } from "framer-motion";
import { ArrowRight, Clock, Package, XCircle } from "lucide-react";
import { Link } from "next-view-transitions";
import { getBrandsByIds, getOrder, getProductsByIds } from "@/lib/data/fetches";
import { Icons } from "@/components/Custom-UI/icons";
import { Button } from "@/components/Shad-UI/button";
import ProductImageFallback from "@/components/Custom-UI/Placeholders/ProductImageFallback";
import { DeliveryCard } from "@/app/checkout/delivery-card";
import { REFUND_STATUS_LABEL } from "@/lib/commerce/orders";
import { StageBar, StatusPill, orderStage } from "@/components/Custom-UI/Orders/OrderStatus";
import { shippingAddressSchema } from "@/lib/commerce/checkout";
import { buildItemSlugId, cn, convertRawPriceToReadablePrice } from "@/lib/utils";

const CONFIRM_POLL_MS = 3_000;
const CONFIRM_WAIT_MS = 30_000;

const EASE = [0.23, 1, 0.32, 1] as const;

const formatWhen = (iso: string) =>
  new Date(iso).toLocaleString("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

function OrderSkeleton() {
  return (
    <div className="mx-auto max-w-5xl animate-pulse space-y-10 px-4 pt-28 md:px-5">
      <div className="space-y-4">
        <div className="size-14 rounded-full bg-neutral-200 dark:bg-neutral-900" />
        <div className="h-12 w-80 rounded-lg bg-neutral-200 dark:bg-neutral-900" />
        <div className="h-4 w-64 rounded bg-neutral-200 dark:bg-neutral-900" />
      </div>
      <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
        <div className="h-72 rounded-2xl bg-neutral-200 dark:bg-neutral-900" />
        <div className="h-56 rounded-2xl bg-neutral-200 dark:bg-neutral-900" />
      </div>
    </div>
  );
}

export default function OrderPage() {
  return (
    <Suspense fallback={<OrderSkeleton />}>
      <OrderView />
    </Suspense>
  );
}

/** A tick that draws itself in: circle first, then the check. */
function DrawnCheck() {
  return (
    <svg viewBox="0 0 56 56" className="size-14 text-emerald-500" aria-hidden="true">
      <motion.circle
        cx="28"
        cy="28"
        r="25"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.6, ease: EASE }}
      />
      <motion.path
        d="M17 29l7.5 7.5L39.5 21"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.4, delay: 0.45, ease: EASE }}
      />
    </svg>
  );
}

function StatusHeader({
  status,
  checkout,
  waitedLong,
  orderNumber,
  placedAt,
}: {
  status: string;
  checkout: string | null;
  waitedLong: boolean;
  orderNumber: string;
  placedAt: string;
}) {
  let icon = (
    <span className="flex size-14 items-center justify-center rounded-full border">
      <Clock className="size-6" />
    </span>
  );
  let title = "Waiting for payment";
  let body = "This order hasn't been paid for yet.";

  if (status === "paid") {
    icon = <DrawnCheck />;
    title = "Order confirmed";
    body =
      checkout === "earlier"
        ? "Your earlier payment went through, so here's that order. Anything you added to your cart since is still there."
        : "Thank you. Each brand is preparing its pieces, and we'll let you know as they ship.";
  } else if (status === "abandoned") {
    icon = (
      <span className="flex size-14 items-center justify-center rounded-full border">
        <XCircle className="size-6 text-neutral-500" />
      </span>
    );
    title = "Checkout not completed";
    body = "This checkout was replaced by a newer one before it was paid.";
  } else if (checkout === "success") {
    title = waitedLong ? "Still confirming your payment" : "Confirming your payment";
    body = waitedLong
      ? "Paystack hasn't told us yet. This can take a minute, and this page updates on its own."
      : "Paystack is letting us know your payment went through.";
    if (!waitedLong) {
      icon = (
        <span className="flex size-14 items-center justify-center rounded-full border">
          <Icons.spinner className="size-6 animate-spin" />
        </span>
      );
    }
  }

  return (
    <header className="space-y-5">
      {icon}
      <div className="space-y-3">
        <h1 className="text-5xl font-semibold leading-none tracking-tight md:text-6xl animate-rise-in">
          {title}
        </h1>
        <p
          className="text-neutral-500 animate-rise-in"
          style={{ animationDelay: "80ms" }}
        >
          Order <span className="font-medium text-current">#{orderNumber}</span> · Placed{" "}
          {formatWhen(placedAt)}
        </p>
      </div>
      <p
        className="max-w-xl text-lg text-neutral-700 dark:text-neutral-300 animate-rise-in"
        style={{ animationDelay: "140ms" }}
      >
        {body}
      </p>
    </header>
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

  const items = order?.order_items ?? [];
  const brandIds = [...new Set(items.map((item) => item.brand_id))];
  const productIds = [...new Set(items.map((item) => item.product_id))];
  const { data: brands } = useQuery(getBrandsByIds(brandIds), {
    enabled: brandIds.length > 0,
  });
  // Only for photos and links: names and prices come from the order itself,
  // as they were when it was paid.
  const { data: products } = useQuery(getProductsByIds(productIds), {
    enabled: productIds.length > 0,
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
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <Package className="size-10 text-neutral-400" />
        <h1 className="text-4xl font-semibold tracking-tight">We couldn&apos;t find that order</h1>
        <p className="max-w-sm text-neutral-500">
          It may belong to another account, or the link may be incomplete.
        </p>
        <Button className="mt-2 rounded-full" asChild>
          <Link href="/profile/orders">Your orders</Link>
        </Button>
      </div>
    );
  }

  if (!order) return <OrderSkeleton />;

  const refunds = order.refunds ?? [];
  const deliveryByBrand = (order.delivery_by_brand ?? {}) as Record<string, number>;
  const brandName = new Map((brands ?? []).map((b) => [b.id, b.name]));
  const productById = new Map((products ?? []).map((p) => [p.id, p]));
  const subtotal =
    order.subtotal_amount ?? items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
  const delivery = order.delivery_amount ?? 0;
  const address = shippingAddressSchema.safeParse(order.shipping_address);
  const paid = order.status === "paid";
  const pieces = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="px-4 pt-28 pb-20 md:px-5">
      <div className="mx-auto max-w-5xl space-y-12">
        <StatusHeader
          status={order.status}
          checkout={checkout}
          waitedLong={waitedLong}
          orderNumber={order.id.slice(0, 8).toUpperCase()}
          placedAt={order.created_at}
        />

        {paid && <StageBar stage={orderStage(items)} />}

        <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
          <div className="min-w-0 space-y-4">
            {brandIds.map((brandId, groupIndex) => {
              const lines = items.filter((item) => item.brand_id === brandId);
              const brandDelivery = Number(deliveryByBrand[brandId] ?? 0);
              return (
                <section
                  key={brandId}
                  className="rounded-2xl border p-5 animate-rise-in"
                  style={{ animationDelay: `${200 + groupIndex * 80}ms` }}
                >
                  <header className="mb-4 flex items-baseline justify-between gap-4">
                    <Link
                      href={`/brands/${brandId}`}
                      className="text-lg font-semibold underline-offset-4 hover:underline"
                    >
                      {brandName.get(brandId) ?? "Brand"}
                    </Link>
                    <span className="text-sm text-neutral-500">
                      Delivery{" "}
                      {brandDelivery === 0 ? "free" : convertRawPriceToReadablePrice(brandDelivery)}
                    </span>
                  </header>

                  <ul className="divide-y">
                    {lines.map((item) => {
                      const product = productById.get(item.product_id);
                      const photo = product?.product_images?.[0];
                      const href = product
                        ? `/shop/${buildItemSlugId(product.slug, product.id)}`
                        : null;
                      const thumb = (
                        <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-neutral-100 dark:bg-neutral-900">
                          {photo ? (
                            <Image
                              src={photo}
                              alt={item.product_name}
                              fill
                              sizes="80px"
                              className="object-cover"
                            />
                          ) : (
                            <ProductImageFallback compact />
                          )}
                        </div>
                      );
                      return (
                        <li key={item.id} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                          {href ? <Link href={href}>{thumb}</Link> : thumb}
                          <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p
                                  className={cn(
                                    "truncate font-medium",
                                    item.status === "cancelled" && "line-through opacity-60",
                                  )}
                                >
                                  {item.product_name}
                                </p>
                                <p className="text-sm text-neutral-500">
                                  {item.variant_label ? `${item.variant_label} · ` : ""}Qty{" "}
                                  {item.quantity}
                                </p>
                              </div>
                              <p className="shrink-0 font-medium tabular-nums">
                                {convertRawPriceToReadablePrice(item.unit_price * item.quantity)}
                              </p>
                            </div>
                            {paid && (
                              <div>
                                <StatusPill status={item.status} />
                              </div>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}

            {address.success && <DeliveryCard address={address.data} />}

            {refunds.length > 0 && (
              <section className="space-y-3 rounded-2xl border p-5">
                <h2 className="text-lg font-semibold">Refunds</h2>
                <ul className="divide-y">
                  {refunds.map((refund) => (
                    <li key={refund.id} className="flex justify-between gap-4 py-2.5">
                      <span>{REFUND_STATUS_LABEL[refund.status] ?? refund.status}</span>
                      <span className="tabular-nums">
                        {convertRawPriceToReadablePrice(refund.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="text-sm text-neutral-500">
                  A refund can take up to 10 business days to reach your account after it&apos;s
                  sent.
                </p>
              </section>
            )}
          </div>

          <aside className="flex h-fit flex-col gap-3 lg:sticky lg:top-24">
            <div className="rounded-2xl border p-6">
              <h2 className="font-semibold">
                Summary{" "}
                <span className="font-normal text-neutral-500">
                  ({pieces} {pieces === 1 ? "piece" : "pieces"})
                </span>
              </h2>
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Subtotal</dt>
                  <dd className="tabular-nums">{convertRawPriceToReadablePrice(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Delivery</dt>
                  <dd className="tabular-nums">
                    {delivery === 0 ? "Free" : convertRawPriceToReadablePrice(delivery)}
                  </dd>
                </div>
              </dl>
              <div className="mt-4 flex items-baseline justify-between border-t pt-4">
                <span className="font-semibold">{paid ? "Paid" : "Total"}</span>
                <span className="text-2xl font-semibold tabular-nums">
                  {convertRawPriceToReadablePrice(order.total_amount)}
                </span>
              </div>
              {paid && order.paid_at && (
                <p className="mt-3 text-xs text-neutral-500">
                  Paid with Paystack on {formatWhen(order.paid_at)}
                  {order.paystack_reference && (
                    <>
                      <br />
                      Reference {order.paystack_reference}
                    </>
                  )}
                </p>
              )}
            </div>

            <Button size="lg" className="group h-12 w-full rounded-full text-base" asChild>
              <Link href="/shop">
                Continue shopping
                <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-1" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-12 w-full rounded-full bg-transparent text-base dark:bg-transparent"
              asChild
            >
              <Link href="/profile/orders">Your orders</Link>
            </Button>
          </aside>
        </div>
      </div>
    </div>
  );
}
