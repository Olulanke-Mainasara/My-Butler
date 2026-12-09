import { requireBrand } from "@/lib/auth/route-guards";
import { limitLookups, lookUpAccount, readPayoutAccount } from "../shared";

// POST /api/brand/payouts/resolve { bankCode, accountNumber } -> { accountName }
// Shows the brand whose account they typed before they save it.
export async function POST(request: Request) {
  const guard = await requireBrand();
  if (guard instanceof Response) return guard;

  const account = await readPayoutAccount(request);
  if (account instanceof Response) return account;

  const limited = limitLookups(guard.user.id);
  if (limited) return limited;

  const resolved = await lookUpAccount(account);
  if (resolved instanceof Response) return resolved;

  return Response.json({ accountName: resolved.accountName });
}
