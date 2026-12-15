import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth/route-guards";
import { createServiceRoleClient } from "@/lib/supabase/service";
import { commissionRateSchema } from "@/lib/forms/schemas";

// POST /api/admin/brands/[id]/commission { rate } -> { rate }
// Sets the share of a brand's item sales that Drape keeps. Checkout reads the
// rate when an order is placed (and snapshots it on the order), so a change
// applies to new orders only. brand_payouts is written by server routes
// alone, so this goes through the service role after the admin check.
export async function POST(request: NextRequest, ctx: RouteContext<"/api/admin/brands/[id]/commission">) {
  const guard = await requireAdmin();
  if (guard instanceof Response) return guard;
  const { id } = await ctx.params;

  const parsed = commissionRateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Enter a rate between 0 and 99." },
      { status: 400 },
    );
  }

  const { data, error } = await createServiceRoleClient()
    .from("brand_payouts")
    .update({ commission_rate: parsed.data.rate, updated_at: new Date().toISOString() })
    .eq("brand_id", id)
    .select("commission_rate")
    .maybeSingle();

  if (error) {
    return Response.json({ error: "That didn't save. Try again." }, { status: 500 });
  }
  if (!data) {
    // The rate lives with the payout details, which exist once the brand
    // has connected a bank account.
    return Response.json(
      { error: "This brand hasn't connected a bank account yet, so it has no rate to change." },
      { status: 409 },
    );
  }
  return Response.json({ rate: Number(data.commission_rate) });
}
