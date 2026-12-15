"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { toast } from "sonner";
import { Check, CircleCheck, X } from "lucide-react";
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
import UserAvatar from "@/components/Custom-UI/Avatar/UserAvatar";
import { Panel, Pill, naira, orderRef, shortDate } from "@/components/Custom-UI/Dashboard/kit";
import {
  getOrdersNeedingReview,
  getPendingBrands,
  getRefundsToApprove,
} from "@/lib/data/fetches";
import {
  approveRefundRequest,
  markOrderReviewed,
  refundOrderInFull,
  updateBrandStatus,
} from "@/lib/data/mutations";
import { supabase } from "@/lib/supabase/client";
import { invalidateTable } from "@/lib/utils";

const REASON_LABEL: Record<string, string> = {
  brand_cancelled: "Brand can't fulfil",
  sold_out: "Sold out after checkout",
  payment_review: "Full refund after review",
};

function Group({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="flex items-center gap-2 text-sm font-medium text-neutral-500">
        {title}
        <span className="rounded-full bg-amber-500 px-1.5 text-xs leading-5 font-semibold text-black tabular-nums">
          {count}
        </span>
      </p>
      <ul className="divide-y rounded-xl border">{children}</ul>
    </div>
  );
}

/**
 * Everything waiting on an admin, at the top of /admin: brand applications,
 * refunds to approve, and payments to check.
 */
export function NeedsAttention({
  className,
  include = ["brands", "refunds", "reviews"],
  hideWhenEmpty = false,
  title = "Needs attention",
}: {
  className?: string;
  /** Which kinds of waiting work to list. */
  include?: ("brands" | "refunds" | "reviews")[];
  /** Render nothing, rather than an "all clear", when nothing's waiting. */
  hideWhenEmpty?: boolean;
  title?: string;
}) {
  const queryClient = useQueryClient();
  const { data: allBrands, isLoading: brandsLoading } = useQuery(getPendingBrands());
  const { data: allRefunds, isLoading: refundsLoading } = useQuery(getRefundsToApprove());
  const { data: allReviews, isLoading: reviewsLoading } = useQuery(getOrdersNeedingReview());
  const brands = include.includes("brands") ? allBrands : [];
  const refunds = include.includes("refunds") ? allRefunds : [];
  const reviews = include.includes("reviews") ? allReviews : [];

  const refresh = () => {
    invalidateTable(queryClient, "refunds");
    invalidateTable(queryClient, "orders");
  };

  const review = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "approved" | "rejected" }) =>
      updateBrandStatus(supabase, id, status),
    onSuccess: (_data, { status }) => {
      invalidateTable(queryClient, "brands");
      toast.success(status === "approved" ? "Brand approved. They've been told." : "Brand rejected.");
    },
    onError: () => toast.error("That didn't save. Try again."),
  });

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

  const busy = approve.isPending || refundInFull.isPending || markFine.isPending || review.isPending;
  const loading = brandsLoading || refundsLoading || reviewsLoading;
  const total = (brands?.length ?? 0) + (refunds?.length ?? 0) + (reviews?.length ?? 0);
  if (hideWhenEmpty && (loading || total === 0)) return null;

  return (
    <Panel
      className={className}
      title={title}
      description={loading ? undefined : total === 0 ? "Nothing's waiting on you." : `${total} waiting on you`}
    >
      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-neutral-200/70 dark:bg-neutral-900" />
          ))}
        </div>
      ) : total === 0 ? (
        <div className="flex h-full min-h-48 flex-col items-center justify-center gap-2 text-center text-neutral-500">
          <CircleCheck className="size-7" />
          <p>All clear. Approvals, refunds and payment checks show up here.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {brands && brands.length > 0 && (
            <Group title="Brand applications" count={brands.length}>
              {brands.map((brand) => (
                <li key={brand.id} className="flex items-center gap-3 p-3">
                  <UserAvatar src={brand.profile_picture} name={brand.name} kind="brand" size={40} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{brand.name}</p>
                    <p className="truncate text-sm text-neutral-500">
                      Applied {shortDate(brand.created_at)}
                      {brand.location ? ` · ${brand.location}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <Button
                      size="icon"
                      variant="outline"
                      className="size-9 rounded-full"
                      aria-label={`Reject ${brand.name}`}
                      disabled={busy}
                      onClick={() => review.mutate({ id: brand.id, status: "rejected" })}
                    >
                      <X />
                    </Button>
                    <Button
                      size="sm"
                      className="rounded-full"
                      disabled={busy}
                      onClick={() => review.mutate({ id: brand.id, status: "approved" })}
                    >
                      <Check /> Approve
                    </Button>
                  </div>
                </li>
              ))}
            </Group>
          )}

          {refunds && refunds.length > 0 && (
            <Group title="Refunds to approve" count={refunds.length}>
              {refunds.map((refund) => (
                <li key={refund.id} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-0.5">
                    <p>
                      <span className="font-semibold">{naira(refund.amount)}</span> to{" "}
                      {refund.orders?.customers?.display_name ?? "a customer"}
                    </p>
                    <p className="text-sm text-neutral-500">
                      {REASON_LABEL[refund.reason] ?? refund.reason}
                      {refund.brands?.name ? ` · ${refund.brands.name}` : " · Whole order"}
                      {refund.includes_delivery ? " · includes delivery" : ""}
                      {refund.orders?.id ? ` · ${orderRef(refund.orders.id)}` : ""}
                    </p>
                    {Number(refund.brand_share_amount) > 0 && (
                      // Paystack takes the whole refund from Drape's balance,
                      // though the brand was already paid its share of it.
                      <p className="text-sm">
                        {refund.brands?.name
                          ? `${refund.brands.name} owes Drape ${naira(Number(refund.brand_share_amount))} once this is refunded.`
                          : `The brands in this order owe Drape ${naira(Number(refund.brand_share_amount))} between them once this is refunded.`}
                      </p>
                    )}
                    {refund.status === "failed" && (
                      <Pill tone="bad" className="mt-1">
                        Paystack couldn&apos;t send it. Approve again to retry.
                      </Pill>
                    )}
                  </div>
                  <Button size="sm" className="shrink-0 rounded-full" disabled={busy} onClick={() => approve.mutate(refund.id)}>
                    Approve refund
                  </Button>
                </li>
              ))}
            </Group>
          )}

          {reviews && reviews.length > 0 && (
            <Group title="Payments to check" count={reviews.length}>
              {reviews.map((order) => (
                <li key={order.id} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-medium">
                      {order.customers?.display_name ?? "A customer"}
                      <span className="font-normal text-neutral-500"> · {orderRef(order.id)}</span>
                    </p>
                    <p className="text-sm text-neutral-500">
                      {order.review_reason === "amount_mismatch"
                        ? `Paystack received ${naira(order.amount_paid ?? 0)}, the order was ${naira(order.total_amount)}`
                        : "Paid after the customer started a new checkout"}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    {/* A wrong amount leaves no order to fulfil, so the only way
                        to settle it is the refund. */}
                    {order.review_reason !== "amount_mismatch" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full"
                        disabled={busy}
                        onClick={() => markFine.mutate(order.id)}
                      >
                        Mark as fine
                      </Button>
                    )}
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" className="rounded-full" disabled={busy}>
                          Refund in full
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            Refund {naira(order.amount_paid ?? order.total_amount)} to{" "}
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
                  </div>
                </li>
              ))}
            </Group>
          )}
        </div>
      )}
    </Panel>
  );
}
