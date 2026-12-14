import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth/route-guards";
import { RefundNotApprovable, approveRefund, refundErrorMessage } from "@/lib/commerce/refunds";

// POST /api/admin/refunds/[id]/approve -> { ok: true } | 409/502 { error }
export async function POST(_request: NextRequest, ctx: RouteContext<"/api/admin/refunds/[id]/approve">) {
  const guard = await requireAdmin();
  if (guard instanceof Response) return guard;
  const { id } = await ctx.params;

  try {
    await approveRefund(id, guard.user.id);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json(
      { error: refundErrorMessage(error) },
      { status: error instanceof RefundNotApprovable ? 409 : 502 },
    );
  }
}
