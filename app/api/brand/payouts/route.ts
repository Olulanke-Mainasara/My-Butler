import { requireBrand } from "@/lib/auth/route-guards";
import { PaystackError, createSubaccount, listBanks, updateSubaccount } from "@/lib/commerce/paystack";
import { createServiceRoleClient } from "@/lib/supabase/service";
import { limitLookups, lookUpAccount, readPayoutAccount } from "./shared";

const DEFAULT_COMMISSION_RATE = 10;

// POST /api/brand/payouts { bankCode, accountNumber }
//   -> { bankName, accountName, accountLast4 }
// Connects (or changes) the brand's payout account. The account is looked up
// again here rather than trusting the name the browser showed, then the
// brand's Paystack subaccount is created or updated, and only after Paystack
// accepts it is brand_payouts saved and the brand marked ready for orders.
function isMissingSubaccount(error: unknown) {
  return (
    error instanceof PaystackError &&
    (error.status === 404 || /not (be )?found/i.test(error.paystackMessage))
  );
}

export async function POST(request: Request) {
  const guard = await requireBrand();
  if (guard instanceof Response) return guard;
  const brandId = guard.user.id;

  const account = await readPayoutAccount(request);
  if (account instanceof Response) return account;

  const limited = limitLookups(brandId);
  if (limited) return limited;

  const resolved = await lookUpAccount(account);
  if (resolved instanceof Response) return resolved;

  let bankName: string | undefined;
  try {
    bankName = (await listBanks()).find((bank) => bank.code === account.bankCode)?.name;
  } catch {
    return Response.json(
      { error: "We couldn't reach Paystack. Try again in a moment." },
      { status: 502 },
    );
  }
  if (!bankName) {
    return Response.json({ error: "Choose your bank from the list." }, { status: 422 });
  }

  const service = createServiceRoleClient();

  const [{ data: brand }, { data: existing }] = await Promise.all([
    service.from("brands").select("name").eq("id", brandId).maybeSingle(),
    service
      .from("brand_payouts")
      .select("subaccount_code, commission_rate")
      .eq("brand_id", brandId)
      .maybeSingle(),
  ]);

  if (!brand) {
    return Response.json({ error: "Your account can't do that." }, { status: 403 });
  }

  const commissionRate = existing?.commission_rate ?? DEFAULT_COMMISSION_RATE;
  const subaccountInput = {
    businessName: brand.name,
    bankCode: account.bankCode,
    accountNumber: account.accountNumber,
    percentageCharge: commissionRate,
  };

  let subaccountCode: string;
  try {
    if (existing) {
      try {
        await updateSubaccount(existing.subaccount_code, subaccountInput);
        subaccountCode = existing.subaccount_code;
      } catch (error) {
        // A code Paystack doesn't know (the seed's placeholders, or one
        // removed in the Paystack dashboard) can't be updated, and checkout
        // can't split into it either. Make a new subaccount instead, so
        // re-saving payout details repairs the brand.
        if (!isMissingSubaccount(error)) throw error;
        subaccountCode = (await createSubaccount(subaccountInput)).subaccountCode;
      }
    } else {
      subaccountCode = (await createSubaccount(subaccountInput)).subaccountCode;
    }
  } catch (error) {
    const status = error instanceof PaystackError ? error.status : "network";
    console.error("paystack subaccount save failed", status);
    return Response.json(
      {
        error:
          error instanceof PaystackError && error.status < 500
            ? "Paystack didn't accept this account. Check the details or try another account."
            : "We couldn't reach Paystack. Try again in a moment.",
      },
      { status: error instanceof PaystackError && error.status < 500 ? 422 : 502 },
    );
  }

  const { error: saveError } = await service.from("brand_payouts").upsert({
    brand_id: brandId,
    bank_code: account.bankCode,
    bank_name: bankName,
    account_number: account.accountNumber,
    account_name: resolved.accountName,
    subaccount_code: subaccountCode,
    commission_rate: commissionRate,
    updated_at: new Date().toISOString(),
  });

  const { error: readyError } = saveError
    ? { error: null }
    : await service.from("brands").update({ payouts_ready: true }).eq("id", brandId);

  if (saveError || readyError) {
    console.error("brand payout save failed", subaccountCode, (saveError ?? readyError)?.code);
    return Response.json(
      { error: "Your account was checked but not saved. Try again." },
      { status: 500 },
    );
  }

  return Response.json({
    bankName,
    accountName: resolved.accountName,
    accountLast4: account.accountNumber.slice(-4),
  });
}
