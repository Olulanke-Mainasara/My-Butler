import "server-only";
import { PaystackError, createRefund } from "@/lib/commerce/paystack";
import { createServiceRoleClient } from "@/lib/supabase/service";

export class RefundNotApprovable extends Error {}

/**
 * Sends an approved refund to Paystack, then marks it processing. Paystack's
 * refund.processed / refund.failed webhook settles it from there.
 *
 * The reference sent to Paystack comes from claim_refund_attempt, which
 * stores it first: approving the same refund again (a double click, two
 * admins, a retry after a failed save) reuses it, and Paystack refuses a
 * second refund under the same reference. A refund Paystack failed is
 * retried under a new one (id-1, id-2, ...).
 */
export async function approveRefund(refundId: string, adminId: string): Promise<void> {
  const service = createServiceRoleClient();

  const { data: refund } = await service
    .from("refunds")
    .select("id, amount, status, orders(paystack_reference)")
    .eq("id", refundId)
    .maybeSingle();

  const transaction = refund?.orders?.paystack_reference;
  if (!refund || !transaction || !["to_approve", "failed"].includes(refund.status)) {
    throw new RefundNotApprovable(
      refund ? `This refund is already ${refund.status.replace("_", " ")}.` : "Refund not found.",
    );
  }

  const { data: refundReference, error: claimError } = await service.rpc(
    "claim_refund_attempt",
    { _refund_id: refund.id },
  );
  if (claimError || !refundReference) {
    throw new RefundNotApprovable("This refund is already with Paystack.");
  }

  const { refundId: paystackRefundId } = await createRefund({
    reference: transaction,
    amountKobo: Math.round(Number(refund.amount) * 100),
    refundReference,
  });

  const { error } = await service.rpc("set_refund_status", {
    _refund_id: refund.id,
    _status: "processing",
    _paystack_refund_id: paystackRefundId,
    _approved_by: adminId,
  });

  if (error) {
    // Paystack has the refund; the webhook can't match it until this is
    // saved, and it retries for hours, so say so rather than hide it.
    console.error("approve refund: saved at Paystack but not here", refund.id, error.message);
    throw new Error("Paystack accepted the refund, but saving it failed. Approve it again.");
  }
}

/** What the admin sees when Paystack refuses a refund. */
export function refundErrorMessage(error: unknown): string {
  if (error instanceof RefundNotApprovable) return error.message;
  if (error instanceof PaystackError) {
    return error.status < 500
      ? `Paystack refused the refund: ${error.paystackMessage}`
      : "Paystack didn't answer. Try again in a moment.";
  }
  return error instanceof Error ? error.message : "The refund didn't go through. Try again.";
}
