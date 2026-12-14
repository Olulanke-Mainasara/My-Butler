"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { toast } from "sonner";
import { Button } from "@/components/Shad-UI/button";
import { Skeleton } from "@/components/Shad-UI/skeleton";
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
import { getOrdersNeedingReview, getRefundsToApprove } from "@/lib/data/fetches";
import { approveRefundRequest, markOrderReviewed, refundOrderInFull } from "@/lib/data/mutations";
import { convertRawPriceToReadablePrice, invalidateTable } from "@/lib/utils";

const REASON_LABEL: Record<string, string> = {
  brand_cancelled: "Brand can't fulfil",
  sold_out: "Sold out after checkout",
  payment_review: "Full refund after review",
};

/** Refunds to approve and payments to check, at the top of /admin. */
export function NeedsAttention() {
  const queryClient = useQueryClient();
  const { data: refunds, isLoading: refundsLoading } = useQuery(getRefundsToApprove());
  const { data: reviews, isLoading: reviewsLoading } = useQuery(getOrdersNeedingReview());

  const refresh = () => {
    invalidateTable(queryClient, "refunds");
    invalidateTable(queryClient, "orders");
  };

  const approve = useMutation({
    mutationFn: approveRefundRequest,
    onSuccess: () => {
      toast.success("Refund sent to Paystack.");
      refresh();
    },
    onError: (error: Error) => {
      toast.error(error.message);
      refresh();
    },
  });

  const refundInFull = useMutation({
    mutationFn: refundOrderInFull,
    onSuccess: () => {
      toast.success("Full refund sent to Paystack.");
      refresh();
    },
    onError: (error: Error) => {
      toast.error(error.message);
      refresh();
    },
  });

  const markFine = useMutation({
    mutationFn: markOrderReviewed,
    onSuccess: () => {
      toast.success("Marked as fine.");
      refresh();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const busy = approve.isPending || refundInFull.isPending || markFine.isPending;

  if (refundsLoading || reviewsLoading) {
    return <Skeleton className="h-24 w-full" />;
  }

  const empty = (refunds?.length ?? 0) === 0 && (reviews?.length ?? 0) === 0;

  return (
    <section className="rounded-xl border p-4 space-y-6">
      <h2 className="text-2xl font-medium">Needs attention</h2>

      {empty && <p className="opacity-70">Nothing needs your attention.</p>}

      {refunds && refunds.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-lg font-medium">Refunds to approve</h3>
          <ul className="divide-y rounded-lg border">
            {refunds.map((refund) => (
              <li
                key={refund.id}
                className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between"
              >
                <div className="space-y-1">
                  <p>
                    <span className="font-medium">
                      {convertRawPriceToReadablePrice(refund.amount)}
                    </span>{" "}
                    to {refund.orders?.customers?.display_name ?? "a customer"}
                  </p>
                  <p className="text-sm opacity-70">
                    {REASON_LABEL[refund.reason] ?? refund.reason}
                    {refund.brands?.name ? ` · ${refund.brands.name}` : " · Whole order"}
                    {refund.includes_delivery ? " · includes delivery" : ""}
                    {refund.orders?.id ? ` · order #${refund.orders.id.slice(0, 8).toUpperCase()}` : ""}
                  </p>
                  {Number(refund.brand_share_amount) > 0 && (
                    // Paystack takes the whole refund from Drape's balance,
                    // though the brand was already paid its share of it.
                    <p className="text-sm">
                      {refund.brands?.name
                        ? `${refund.brands.name} owes Drape ${convertRawPriceToReadablePrice(Number(refund.brand_share_amount))} once this is refunded.`
                        : `The brands in this order owe Drape ${convertRawPriceToReadablePrice(Number(refund.brand_share_amount))} between them once this is refunded.`}
                    </p>
                  )}
                  {refund.status === "failed" && (
                    <p className="text-sm text-red-600">
                      Paystack couldn&apos;t send this refund. Approve it again to retry.
                    </p>
                  )}
                </div>
                <Button
                  size="sm"
                  disabled={busy}
                  onClick={() => approve.mutate(refund.id)}
                >
                  Approve refund
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {reviews && reviews.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-lg font-medium">Payments to check</h3>
          <ul className="divide-y rounded-lg border">
            {reviews.map((order) => (
              <li
                key={order.id}
                className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between"
              >
                <div className="space-y-1">
                  <p className="font-medium">
                    {order.customers?.display_name ?? "A customer"}
                    <span className="font-normal opacity-70">
                      {" "}
                      · order #{order.id.slice(0, 8).toUpperCase()}
                    </span>
                  </p>
                  <p className="text-sm opacity-70">
                    {order.review_reason === "amount_mismatch"
                      ? `Paystack received ${convertRawPriceToReadablePrice(order.amount_paid ?? 0)}, order expected ${convertRawPriceToReadablePrice(order.total_amount)}`
                      : "Paid after the customer started a new checkout"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="sm" disabled={busy}>
                        Refund in full
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          Refund{" "}
                          {convertRawPriceToReadablePrice(order.amount_paid ?? order.total_amount)} to{" "}
                          {order.customers?.display_name ?? "this customer"}?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          Paystack sends the whole payment back, and it can&apos;t be undone.
                          {order.status === "paid"
                            ? " Items not yet shipped are cancelled and their stock put back."
                            : ""}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Keep it</AlertDialogCancel>
                        <AlertDialogAction onClick={() => refundInFull.mutate(order.id)}>
                          Refund in full
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                  {/* A wrong amount leaves no order to fulfil, so the only way
                      to settle it is the refund. */}
                  {order.review_reason !== "amount_mismatch" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => markFine.mutate(order.id)}
                    >
                      Mark as fine
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
