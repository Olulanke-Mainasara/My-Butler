"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { toast } from "sonner";
import { MapPin, Phone, Receipt, Truck } from "lucide-react";
import { useBrandProfile } from "@/components/Providers/UserProvider";
import { Button } from "@/components/Shad-UI/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/Shad-UI/alert-dialog";
import ProductImageFallback from "@/components/Custom-UI/Placeholders/ProductImageFallback";
import {
  EmptyState,
  PageHeader,
  Pill,
  RowsSkeleton,
  SearchField,
  SegmentedTabs,
  longDate,
  naira,
  orderRef,
} from "@/components/Custom-UI/Dashboard/kit";
import { getBrandOrderItems, getBrandProducts } from "@/lib/data/fetches";
import { cancelOrderItems, updateOrderItemStatus } from "@/lib/data/mutations";
import { supabase } from "@/lib/supabase/client";
import { invalidateTable, phoneHref } from "@/lib/utils";

type Address = {
  fullName?: string;
  phone?: string;
  street?: string;
  city?: string;
  state?: string;
  notes?: string;
  // Older seed orders used these names.
  recipient_name?: string;
  address?: string;
};

const ACTION_ERRORS: Record<string, string> = {
  ALREADY_SHIPPED: "That item has already shipped, so it can't be cancelled.",
  INVALID_TRANSITION: "That item has moved on already. Refresh to see its status.",
  NOT_ALLOWED: "You can't change that item.",
};

// What the brand needs to do with a line, in its words.
const LINE_STATE: Record<string, { label: string; tone: "warn" | "info" | "good" | "neutral" }> = {
  pending: { label: "To send", tone: "warn" },
  shipped: { label: "Shipped", tone: "info" },
  delivered: { label: "Delivered", tone: "good" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

type Tab = "to-send" | "shipped" | "delivered" | "cancelled" | "all";

/** Where an order is for this brand: the least advanced of its live lines. */
function bucket(lines: { status: string }[]): Exclude<Tab, "all"> {
  if (lines.some((l) => l.status === "pending")) return "to-send";
  if (lines.some((l) => l.status === "shipped")) return "shipped";
  if (lines.some((l) => l.status === "delivered")) return "delivered";
  return "cancelled";
}

export default function BrandOrdersPage() {
  const brand = useBrandProfile();
  const brandId = brand?.id ?? "";
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("to-send");
  const [search, setSearch] = useState("");

  const { data: lines, isLoading } = useQuery(getBrandOrderItems(brandId), { enabled: !!brandId });
  const { data: products } = useQuery(getBrandProducts(brandId), { enabled: !!brandId });
  const photo = new Map((products ?? []).map((p) => [p.id, p.product_images?.[0]]));

  const onError = (error: Error) =>
    toast.error(ACTION_ERRORS[error.message] ?? "That didn't go through. Try again.");
  const refresh = () => {
    invalidateTable(queryClient, "order_items");
    invalidateTable(queryClient, "orders");
  };

  const move = useMutation({
    mutationFn: ({ itemId, status }: { itemId: string; status: "shipped" | "delivered" }) =>
      updateOrderItemStatus(supabase, itemId, status),
    onSuccess: (_, { status }) => {
      toast.success(status === "shipped" ? "Marked shipped. The customer has been told." : "Marked delivered.");
      refresh();
    },
    onError,
  });

  const cancel = useMutation({
    mutationFn: (itemId: string) => cancelOrderItems(supabase, [itemId]),
    onSuccess: () => {
      toast.success("Item cancelled. Drape will approve the customer's refund.");
      refresh();
    },
    onError,
  });

  const busy = move.isPending || cancel.isPending;

  // The overview links to /brand-dashboard/orders#<order id>. The order
  // isn't on the page until the lines load, so scroll to it then.
  const loaded = !!lines;
  useEffect(() => {
    if (!loaded || !window.location.hash) return;
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: "start" });
  }, [loaded]);

  // Lines grouped by order, newest order first.
  const grouped = new Map<string, NonNullable<typeof lines>>();
  for (const line of lines ?? []) {
    grouped.set(line.order_id, [...(grouped.get(line.order_id) ?? []), line]);
  }
  const orders = [...grouped.entries()].map(([id, orderLines]) => ({
    id,
    lines: orderLines,
    order: orderLines[0].orders,
    bucket: bucket(orderLines),
    address: (orderLines[0].orders.shipping_address ?? {}) as Address,
  }));

  const count = (t: Exclude<Tab, "all">) => orders.filter((o) => o.bucket === t).length;
  const q = search.trim().toLowerCase();
  const shown = orders
    .filter((o) => tab === "all" || o.bucket === tab)
    .filter((o) => {
      if (!q) return true;
      const name = (o.address.fullName ?? o.address.recipient_name ?? "").toLowerCase();
      return (
        name.includes(q) ||
        orderRef(o.id).toLowerCase().includes(q) ||
        o.lines.some((l) => l.product_name.toLowerCase().includes(q))
      );
    });
  // The queue reads oldest first; everything else newest first.
  if (tab === "to-send") shown.reverse();

  const toSend = count("to-send");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders."
        aside={lines ? (toSend > 0 ? `${toSend} to send.` : "Nothing to send.") : null}
        description="Mark each item shipped when it leaves you, and delivered when it arrives. The customer hears about both."
      />

      {isLoading || !brand ? (
        <RowsSkeleton rows={3} className="[&>div]:h-48" />
      ) : orders.length === 0 ? (
        <EmptyState icon={Receipt} title="No orders yet">
          When a customer buys from you, the order lands here with their delivery address.
        </EmptyState>
      ) : (
        <>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <SegmentedTabs
              label="Order status"
              value={tab}
              onChange={setTab}
              options={[
                { value: "to-send", label: "To send", count: toSend },
                { value: "shipped", label: "Shipped", count: count("shipped") },
                { value: "delivered", label: "Delivered", count: count("delivered") },
                { value: "cancelled", label: "Cancelled", count: count("cancelled") },
                { value: "all", label: "All", count: orders.length },
              ]}
            />
            <SearchField value={search} onChange={setSearch} placeholder="Customer, product or order #" />
          </div>

          {shown.length === 0 ? (
            <p className="rounded-2xl border border-dashed py-12 text-center text-neutral-500">
              {tab === "to-send" && !q ? "You're all caught up." : "No orders here."}
            </p>
          ) : (
            <ul className="space-y-4">
              {shown.map(({ id, lines: orderLines, order, address }) => {
                const deliveryFee = Number(
                  (order.delivery_by_brand as Record<string, number> | null)?.[brandId] ?? 0,
                );
                const live = orderLines.filter((l) => l.status !== "cancelled");
                const yours =
                  live.reduce((sum, l) => sum + Number(l.vendor_amount ?? 0), 0) +
                  (live.length > 0 ? deliveryFee : 0);
                return (
                  <li
                    key={id}
                    id={id}
                    className="scroll-mt-24 overflow-hidden rounded-2xl border bg-lightSurface target:ring-2 target:ring-amber-500 dark:bg-darkSurface"
                  >
                    <header className="flex flex-col gap-4 border-b p-5 md:flex-row md:items-start md:justify-between">
                      <div className="space-y-1">
                        <p className="text-lg font-semibold tracking-tight">
                          {address.fullName ?? address.recipient_name ?? "Customer"}
                        </p>
                        <p className="text-sm text-neutral-500">
                          {orderRef(id)} · {longDate(order.created_at)}
                        </p>
                      </div>
                      <address className="space-y-1 text-sm not-italic md:max-w-xs md:text-right">
                        <p className="flex items-start gap-1.5 md:justify-end">
                          <MapPin className="mt-0.5 size-3.5 shrink-0 text-neutral-400" />
                          <span>
                            {[address.street ?? address.address, address.city, address.state]
                              .filter(Boolean)
                              .join(", ") || "No address given"}
                          </span>
                        </p>
                        {address.phone ? (
                          <p className="flex items-center gap-1.5 md:justify-end">
                            <Phone className="size-3.5 text-neutral-400" />
                            <a href={phoneHref(address.phone) ?? undefined} className="hover:underline">
                              {address.phone}
                            </a>
                          </p>
                        ) : null}
                        {address.notes ? <p className="text-neutral-500">“{address.notes}”</p> : null}
                      </address>
                    </header>

                    <ul className="divide-y">
                      {orderLines.map((line) => {
                        const state = LINE_STATE[line.status] ?? { label: line.status, tone: "neutral" as const };
                        const src = photo.get(line.product_id);
                        return (
                          <li
                            key={line.id}
                            className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between md:px-5"
                          >
                            <div className="flex items-center gap-3">
                              <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-neutral-200 dark:bg-neutral-800">
                                {src ? (
                                  <Image src={src} alt="" fill sizes="56px" className="object-cover" />
                                ) : (
                                  <ProductImageFallback compact />
                                )}
                              </div>
                              <div className="min-w-0 space-y-0.5">
                                <p className="font-medium">{line.product_name}</p>
                                <p className="text-sm text-neutral-500">
                                  {line.variant_label ? `${line.variant_label} · ` : ""}
                                  {line.quantity} × {naira(Number(line.unit_price))} · you get{" "}
                                  {naira(Number(line.vendor_amount ?? 0))}
                                </p>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 md:justify-end">
                              <Pill tone={state.tone}>{state.label}</Pill>
                              {line.status === "pending" && (
                                <>
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <Button size="sm" variant="ghost" className="rounded-full" disabled={busy}>
                                        Can&apos;t fulfil
                                      </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>Cancel {line.product_name}?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                          The customer is refunded for it once Drape approves the refund. This
                                          can&apos;t be undone.
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel>Keep it</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => cancel.mutate(line.id)}>
                                          Cancel item
                                        </AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                  <Button
                                    size="sm"
                                    className="rounded-full"
                                    disabled={busy}
                                    onClick={() => move.mutate({ itemId: line.id, status: "shipped" })}
                                  >
                                    <Truck /> Mark shipped
                                  </Button>
                                </>
                              )}
                              {line.status === "shipped" && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="rounded-full"
                                  disabled={busy}
                                  onClick={() => move.mutate({ itemId: line.id, status: "delivered" })}
                                >
                                  Mark delivered
                                </Button>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>

                    <footer className="flex flex-wrap items-center justify-between gap-2 border-t bg-neutral-50 px-5 py-3 text-sm dark:bg-neutral-950">
                      <span className="text-neutral-500">
                        Delivery {deliveryFee === 0 ? "free" : `${naira(deliveryFee)}, yours in full`}
                      </span>
                      <span>
                        You get <span className="font-semibold">{naira(yours)}</span>
                      </span>
                    </footer>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
