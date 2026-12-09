import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth/route-guards";
import { createServiceRoleClient } from "@/lib/supabase/service";

// POST /api/admin/orders/[id]/reviewed -> { ok: true }
// "Mark as fine" for an order held for review.
export async function POST(_request: NextRequest, ctx: RouteContext<"/api/admin/orders/[id]/reviewed">) {
  const guard = await requireAdmin();
  if (guard instanceof Response) return guard;
  const { id } = await ctx.params;

  const { error } = await createServiceRoleClient().rpc("mark_order_reviewed", { _order_id: id });
  if (error) {
    return Response.json({ error: "That didn't save. Try again." }, { status: 500 });
  }
  return Response.json({ ok: true });
}
