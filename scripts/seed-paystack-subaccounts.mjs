// Gives every seeded brand a real Paystack *test* subaccount, so checkout
// works locally after `supabase db reset`.
//
//   npm run paystack:seed
//
// supabase/seed.sql gives brands placeholder subaccount codes
// (ACCT_yorubaweave, ...). Paystack has never heard of them, so checkout
// fails with "Some subaccount(s) could not be found". This script checks
// each brand_payouts code with Paystack and, for any it doesn't know,
// points the brand at a test subaccount: one it made on an earlier run
// (matched by name, so resets don't pile up duplicates) or a new one.
//
// Local only: it refuses to run unless Supabase is on localhost and the
// Paystack key is a test key (sk_test_...). Subaccounts use Paystack's test
// bank details (Zenith 057 / 1000000001), which test mode accepts without
// using up its 3-a-day live bank lookups.

import nextEnv from "@next/env";
import { createClient } from "@supabase/supabase-js";

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd(), true); // the same .env files `next dev` reads

const PAYSTACK = "https://api.paystack.co";
const TEST_BANK = { code: "057", name: "Zenith Bank", accountNumber: "1000000001", accountName: "QA TEST" };
const NAME_SUFFIX = " (Drape local)";

function fail(message) {
  console.error(`paystack:seed: ${message}`);
  process.exit(1);
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SECRET_KEY;
const paystackKey = process.env.PAYSTACK_SECRET_KEY;

if (!supabaseUrl || !supabaseKey) fail("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set.");
if (!paystackKey) fail("PAYSTACK_SECRET_KEY must be set.");
if (!["localhost", "127.0.0.1"].includes(new URL(supabaseUrl).hostname)) {
  fail(`refusing to run: Supabase is ${new URL(supabaseUrl).host}, not your local stack.`);
}
if (!paystackKey.startsWith("sk_test_")) fail("refusing to run: PAYSTACK_SECRET_KEY isn't a test key.");

async function paystack(path, init = {}) {
  const res = await fetch(`${PAYSTACK}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${paystackKey}`, "Content-Type": "application/json" },
  });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok && body.status === true, status: res.status, body };
}

/** Subaccounts on the test account, by business name. */
async function existingByName() {
  const byName = new Map();
  for (let page = 1; page <= 20; page++) {
    const { ok, body } = await paystack(`/subaccount?perPage=100&page=${page}`);
    if (!ok) fail(`couldn't list subaccounts (${body.message ?? "unknown error"}).`);
    for (const sub of body.data) byName.set(sub.business_name, sub.subaccount_code);
    if (page >= (body.meta?.pageCount ?? 1)) break;
  }
  return byName;
}

const db = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data: payouts, error } = await db
  .from("brand_payouts")
  .select("brand_id, subaccount_code, commission_rate, brands(name)")
  .order("brand_id");
if (error) fail(`couldn't read brand_payouts (${error.message}).`);
if (!payouts.length) {
  console.log("paystack:seed: no brand_payouts rows, nothing to do.");
  process.exit(0);
}

const known = await existingByName();
let kept = 0;
let reused = 0;
let created = 0;

for (const row of payouts) {
  const brandName = row.brands?.name ?? row.brand_id;
  const lookup = await paystack(`/subaccount/${encodeURIComponent(row.subaccount_code)}`);
  if (lookup.ok) {
    kept++;
    continue;
  }

  const businessName = `${brandName}${NAME_SUFFIX}`;
  let code = known.get(businessName);
  if (code) {
    reused++;
  } else {
    const { ok, body } = await paystack("/subaccount", {
      method: "POST",
      body: JSON.stringify({
        business_name: businessName,
        settlement_bank: TEST_BANK.code,
        account_number: TEST_BANK.accountNumber,
        percentage_charge: Number(row.commission_rate),
        description: "Test subaccount for a brand in supabase/seed.sql",
      }),
    });
    if (!ok) fail(`couldn't create a subaccount for ${brandName} (${body.message ?? "unknown error"}).`);
    code = body.data.subaccount_code;
    known.set(businessName, code);
    created++;
  }

  const { error: saveError } = await db
    .from("brand_payouts")
    .update({
      subaccount_code: code,
      bank_code: TEST_BANK.code,
      bank_name: TEST_BANK.name,
      account_number: TEST_BANK.accountNumber,
      account_name: TEST_BANK.accountName,
      updated_at: new Date().toISOString(),
    })
    .eq("brand_id", row.brand_id);
  if (saveError) fail(`couldn't save ${brandName}'s subaccount (${saveError.message}).`);

  console.log(`  ${brandName}: ${row.subaccount_code} -> ${code}`);
}

console.log(
  `paystack:seed: ${payouts.length} brands. ${kept} already fine, ${reused} reused, ${created} created.`,
);
