import { requireBrand } from "@/lib/auth/route-guards";
import { PaystackError, listBanks } from "@/lib/commerce/paystack";

// GET /api/paystack/banks: Nigerian banks for the payout form. The Paystack
// call itself is cached for a day in lib/commerce/paystack.ts.
export async function GET() {
  const guard = await requireBrand();
  if (guard instanceof Response) return guard;

  try {
    return Response.json({ banks: await listBanks() });
  } catch (error) {
    console.error(
      "paystack banks failed",
      error instanceof PaystackError ? error.status : "network",
    );
    return Response.json(
      { error: "Couldn't load the bank list. Try again in a moment." },
      { status: 502 },
    );
  }
}
