import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth/route-guards";
import { approveRefund, refundErrorMessage } from "@/lib/commerce/refunds";
import { createServiceRoleClient } from "@/lib/supabase/service";

// POST /api/admin/orders/[id]/refund -> { ok: true } | 409/502 { error }
// "Refund in full" for an order held for review: creates the full refund,
// then approves it straight away.
export async function POST(_request: NextRequest, ctx: RouteContext<"/api/admin/orders/[id]/refund">) {
  const guard = await requireAdmin();
  if (guard instanceof Response) return guard;
  const { id } = await ctx.params;

  const { data: refundId, error } = await createServiceRoleClient().rpc(
    "create_admin_review_refund",
    { _order_id: id },
  );

  if (error || !refundId) {
    return Response.json(
      { error: "This order can't be refunded from here. It may already be reviewed." },
      { status: 409 },
    );
  }

  try {
    await approveRefund(refundId, guard.user.id);
    return Response.json({ ok: true });
  } catch (approveError) {
    // The refund exists and waits in "Refunds to approve" for another try.
    return Response.json({ error: refundErrorMessage(approveError) }, { status: 502 });
  }
}
