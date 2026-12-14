"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { toast } from "sonner";
import { useBrandProfile } from "@/components/Providers/UserProvider";
import LoadingSkeleton from "@/components/Custom-UI/Skeletons/LoadingSkeleton";
import { Badge } from "@/components/Shad-UI/badge";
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
import { getBrandOrderItems } from "@/lib/data/fetches";
import { cancelOrderItems, updateOrderItemStatus } from "@/lib/data/mutations";
import { LINE_STATUS_LABEL } from "@/lib/commerce/orders";
import { supabase } from "@/lib/supabase/client";
import {
  convertRawDateToReadableDate,
  convertRawPriceToReadablePrice,
  invalidateTable,
} from "@/lib/utils";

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

export default function BrandOrdersPage() {
  const brandProfile = useBrandProfile();
  const queryClient = useQueryClient();

  const { data: lines } = useQuery(getBrandOrderItems(brandProfile?.id || ""), {
    enabled: !!brandProfile?.id,
  });

  const onError = (error: Error) =>
    toast.error(ACTION_ERRORS[error.message] ?? "That didn't go through. Try again.");
  const onSuccess = () => {
    invalidateTable(queryClient, "order_items");
    invalidateTable(queryClient, "orders");
  };

  const move = useMutation({
    mutationFn: ({ itemId, status }: { itemId: string; status: "shipped" | "delivered" }) =>
      updateOrderItemStatus(supabase, itemId, status),
    onSuccess: (_, { status }) => {
      toast.success(status === "shipped" ? "Marked shipped. The customer has been told." : "Marked delivered.");
      onSuccess();
    },
    onError,
  });

  const cancel = useMutation({
    mutationFn: (itemId: string) => cancelOrderItems(supabase, [itemId]),
    onSuccess: () => {
      toast.success("Item cancelled. Drape will approve the customer's refund.");
      onSuccess();
    },
    onError,
  });

  const busy = move.isPending || cancel.isPending;

  // Lines grouped by order, newest order first.
  const orders = new Map<string, NonNullable<typeof lines>>();
  for (const line of lines ?? []) {
    orders.set(line.order_id, [...(orders.get(line.order_id) ?? []), line]);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="space-y-1 text-center md:text-left">
        <h1 className="text-4xl font-bold tracking-tight">Orders</h1>
        <p className="opacity-70">What customers have paid for, and what&apos;s left to send.</p>
      </div>

      {!lines ? (
        <LoadingSkeleton />
      ) : orders.size === 0 ? (
        <div className="text-center py-10 border rounded-lg text-xl">
          <p>No orders yet.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {[...orders.entries()].map(([orderId, orderLines]) => {
            const order = orderLines[0].orders;
            const address = (order.shipping_address ?? {}) as Address;
            const deliveryFee = Number(
              (order.delivery_by_brand as Record<string, number> | null)?.[brandProfile?.id ?? ""] ?? 0,
            );
            return (
              <section key={orderId} className="rounded-xl border">
                <header className="flex flex-col gap-2 border-b p-4 md:flex-row md:justify-between">
                  <div>
                    <p className="text-lg font-medium">Order #{orderId.slice(0, 8).toUpperCase()}</p>
                    <p className="text-sm opacity-70">{convertRawDateToReadableDate(order.created_at)}</p>
                  </div>
                  <address className="not-italic text-sm md:text-right">
                    <p className="font-medium">{address.fullName ?? address.recipient_name}</p>
                    <p>{address.street ?? address.address}</p>
                    <p>{[address.city, address.state].filter(Boolean).join(", ")}</p>
                    {address.phone && <p>{address.phone}</p>}
                    {address.notes && <p className="opacity-70">{address.notes}</p>}
                  </address>
                </header>

                <ul className="divide-y">
                  {orderLines.map((line) => (
                    <li
                      key={line.id}
                      className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between"
                    >
                      <div className="space-y-1">
                        <p>{line.product_name}</p>
                        <p className="text-sm opacity-70">
                          {line.variant_label ? `${line.variant_label} · ` : ""}Qty {line.quantity} · You
                          receive {convertRawPriceToReadablePrice(line.vendor_amount ?? 0)}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{LINE_STATUS_LABEL[line.status] ?? line.status}</Badge>
                        {line.status === "pending" && (
                          <>
                            <Button
                              size="sm"
                              disabled={busy}
                              onClick={() => move.mutate({ itemId: line.id, status: "shipped" })}
                            >
                              Mark shipped
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button size="sm" variant="outline" disabled={busy}>
                                  Can&apos;t fulfil
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Cancel this item?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    The customer will be refunded once Drape approves it.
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
                          </>
                        )}
                        {line.status === "shipped" && (
                          <Button
                            size="sm"
                            disabled={busy}
                            onClick={() => move.mutate({ itemId: line.id, status: "delivered" })}
                          >
                            Mark delivered
                          </Button>
                        )}
                      </div>
                    </li>
                  ))}
                  <li className="flex justify-between px-4 py-3 text-sm">
                    <span className="opacity-70">Delivery fee (yours in full)</span>
                    <span>{deliveryFee === 0 ? "Free" : convertRawPriceToReadablePrice(deliveryFee)}</span>
                  </li>
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
