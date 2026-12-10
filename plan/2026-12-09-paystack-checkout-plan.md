# Paystack checkout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Customers pay for multi-brand carts in one Paystack split payment.
Brands connect payouts and fulfil or cancel lines. Admins approve refunds.
Clients can no longer create orders or read payout details.

**Architecture:** Next.js route handlers talk to Paystack: they initialize
transactions, verify them, check webhook signatures, and create subaccounts
and refunds. Postgres `SECURITY DEFINER` functions do every multi-table
money write in one transaction: creating the order, confirming the payment,
cancelling lines and creating refunds. Browser reads keep going through
`lib/fetches.ts` with RLS.

**Tech Stack:** Next.js 16.5 App Router, React 19.3, Supabase (Postgres 15
live, 17 local), supabase-js 2.112, TanStack Query 5, zod 4,
react-hook-form 7, Paystack REST API (plain `fetch`), pgTAP via `supabase
test db`.

**Spec:** `plan/2026-12-09-paystack-checkout-design.md`

**Execution (decided by the user):** inline, with
superpowers:executing-plans, by one session doing the tasks itself. Don't
use subagent-driven-development. The pgTAP test files are committed.

## Global Constraints

- Read the relevant page in `node_modules/next/dist/docs/` before writing
  Next.js code. Route handler `params` is a `Promise`, so use
  `RouteContext<'/path/[id]'>`. GET route handlers aren't cached. Cache the
  bank list with `fetch(…, { next: { revalidate: 86400 } })`.
- Money:
  - All money math is in **kobo integers inside SQL**. Tables keep naira
    `numeric`, converted with `round(naira * 100)`.
  - Commission is `round(line_kobo * commission_rate / 100)` **per line**,
    summed per brand.
  - `share_kobo = items_kobo - commission_kobo + delivery_kobo`.
  - `delivery_kobo = 0` when every one of that brand's lines is a
    `free_shipping` product.
- Paystack split: `{ type: "flat", currency: "NGN", bearer_type: "account",
  subaccounts: [{ subaccount, share }] }`.
- Paystack calls:
  - Plain `fetch` to `https://api.paystack.co` with `Authorization: Bearer
    ${process.env.PAYSTACK_SECRET_KEY}`. Test keys only during this build.
  - Never print, log or echo a key. To call Paystack from the shell, load
    `.env.local` into the environment and reference `$PAYSTACK_SECRET_KEY`.
- Server keys:
  - `SUPABASE_SECRET_KEY`, the new `sb_secret_…` key, replaces the legacy
    `SUPABASE_SERVICE_ROLE_KEY`. Supabase retires legacy keys, and secret
    keys return 401 if used from a browser.
  - `PAYSTACK_SECRET_KEY` (`sk_test_…` now, the live key later under the
    same name).
- Enumerations (exact strings):
  - Order status: `pending`, `paid`, `abandoned`
  - Line status: `pending`, `shipped`, `delivered`, `cancelled`
  - Refund status: `to_approve`, `processing`, `refunded`, `failed`
  - Refund reason: `brand_cancelled`, `sold_out`, `payment_review`
  - Review reason: `amount_mismatch`, `paid_after_replaced`
- SQL errors raised for the UI use the message format `CODE` or
  `CODE:detail`, with these codes: `EMPTY_CART`, `OUT_OF_STOCK:<product
  name>:<available>`, `NOT_TAKING_ORDERS:<brand name>`,
  `TOO_MANY_BRANDS:<max>`, `INVALID_VARIANT`, `VARIANT_REQUIRED`,
  `NOT_ALLOWED`, `INVALID_TRANSITION`, `ALREADY_SHIPPED`, `MIXED_ORDERS`,
  `INVALID_FEE`. Don't wrap them in another message.
- Every new or replaced SQL function:
  - `SECURITY DEFINER` (except `toggle_cart`, which stays `SECURITY
    INVOKER`), with `set search_path = ''` and schema-qualified names.
  - Service-only functions: `revoke execute … from public, anon,
    authenticated; grant execute … to service_role`.
- Migrations:
  - Create each one with `supabase migration new <name>`.
  - Test with `supabase db reset --local`, which also runs `seed.sql`.
  - Never apply to live. The user runs `supabase db push`, and live checks
    are read-only `execute_sql`.
- After each migration: `supabase gen types typescript --local >
  types/database.types.ts`.
- UI:
  - Flat colour, no gradients, no glassmorphism, no all-caps eyebrow
    labels, sentence-case headings.
  - Use existing `components/Shad-UI/*`, and format prices with
    `convertRawPriceToReadablePrice`.
- Data fetching:
  - Browser reads are functions in `lib/fetches.ts`, used with `useQuery`
    from `@supabase-cache-helpers/postgrest-react-query`.
  - Writes go through `lib/mutations.ts` with TanStack `useMutation`, and
    invalidate with `invalidateTable()`.
- pgTAP files:
  - start with `begin; create extension if not exists pgtap with schema
    extensions; select plan(<n>);` and end with `select * from finish();
    rollback;`
  - switch users with `set local role …` and `set local
    request.jwt.claims = …`
  - build their own products and fixtures inside the transaction, reusing
    seed users and brands by id
- Testing:
  - pgTAP files in `supabase/tests/`, run with `supabase test db`, and
    committed with their task.
  - TypeScript is verified with `npx tsc --noEmit` and `npm run lint`, then
    `npm run build` at the end. No TS test runner is added.
- Git:
  - Never stage `AGENTS.md`.
  - Commit messages are sentence case and end with `Co-Authored-By: Claude
    Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **The webhook and the callback confirm the same payment at the same
   moment.** Stock is reduced once and there's one set of splits. Covered
   by the concurrent replay in Task 15, step 5.
2. **The customer edits their cart in another tab while paying.** Only the
   ordered product and variant pairs leave the cart. Covered by Task 5,
   test `unordered cart rows survive`.
3. **The cart quantity is above stock at checkout.** Refused with "Only N
   left". Covered by Task 4, test `out of stock reports available count`.
4. **A brand changes its bank, or is rejected, between checkout and
   payment.** The splits record the subaccount Paystack actually paid.
   Covered by Task 5, test `splits use the checkout-time subaccount`.
5. **Prices with odd kobo, or decimals beyond kobo.** The total always
   equals the sum of shares plus the sum of commissions. Covered by Task 4,
   test `total equals shares plus commission`.

---

### Task 1: Local stack and Paystack facts

No product code. It confirms the facts the later tasks depend on, and
records them in the design doc.

**Files:**
- Modify: `plan/2026-12-09-paystack-checkout-design.md` (section "Paystack
  facts this design relies on")

**Interfaces:**
- Produces:
  - `PAYSTACK_MAX_SPLIT_SUBACCOUNTS` (the integer used by Task 4)
  - the refund webhook event names and the refund id field (used by Tasks 5
    and 11)
  - the webhook signature header and algorithm (used by Task 7)

- [ ] **Step 1: Check the env var names are present, without values**

Run: `grep -o "^PAYSTACK_SECRET_KEY=\|^SUPABASE_SECRET_KEY=" .env.local`
Expected: both names are printed. If either is missing, stop and ask the
user to add it. On 2026-12-09, `.env.local` still had the old names
`PAYSTACK_TEST_SECRET_KEY` and `SUPABASE_SERVICE_ROLE_KEY`; the user is
renaming them.

- [ ] **Step 2: Start the local stack**

Ask the user to start Docker Desktop. Then run `supabase start && supabase db reset --local`.
Expected: "Finished supabase db reset".

Then check that `.env.development.local` has `SUPABASE_SECRET_KEY` for the
local stack, by name only. If it doesn't, ask the user before adding it
with `supabase status -o env | grep '^SECRET_KEY=' | sed
's/^SECRET_KEY=/SUPABASE_SECRET_KEY=/' >> .env.development.local`. This
never prints the key. If this CLI version has no `SECRET_KEY` line, keep
the local legacy key under the new name instead.

- [ ] **Step 3: Get the webhook and refund facts from the docs**

Ask the user to either paste Paystack's "Webhooks" and "Refunds" pages, or
allow reading them in their Chrome. Record:
- the signature header and algorithm
- the success event name
- the refund event names
- the field in a refund event that matches the `POST /refund` response
  (`data.id` or a reference)
- the retry schedule

- [ ] **Step 4: Probe the API in test mode**

Load `.env.local` into the environment, then call with `curl`:
- `GET /bank?country=nigeria&perPage=100`
- `GET /bank/resolve` with one test account. Find which accounts resolve
  in test mode.
- `POST /subaccount` twice, to create two test subaccounts
- `POST /transaction/initialize` with a 2-subaccount flat split
- the same call with a 30-subaccount split, to find the limit
- the same call with shares that leave the main account ₦150 on a ₦4,500
  total (the fee-edge case)

Record each response's `status` and `message`. Print no headers.

- [ ] **Step 5: Write the findings into the design doc and commit**

(The design doc and this plan are committed on their own, as "Add the
Paystack checkout design and plan", when the user approves the plan.)

```bash
git add plan/2026-12-09-paystack-checkout-design.md
git commit -m "Record confirmed Paystack facts for checkout"
```

---

### Task 2: Lock down orders and move payout details off `brands`

**Files:**
- Create: `supabase/migrations/<ts>_lock_down_orders_and_move_brand_payouts.sql`
- Create: `supabase/tests/01_order_lockdown.test.sql`
- Modify: `supabase/seed.sql` (lines 96–105: the brand updates)
- Modify: `lib/fetches.ts` (`getBrandProfile`; add `getBrandPayout`)
- Modify: `types/database.types.ts` (regenerated)
- Modify: `types/system-types/BrandProfile.ts`, plus any file that
  `grep -rn "payout_\|paystack_subaccount_code\|commission_rate" app
  components hooks lib types/system-types` finds

**Interfaces:**
- Produces:
  - table `public.brand_payouts(brand_id uuid pk → brands on delete
    cascade, bank_code text not null, bank_name text not null,
    account_number text not null, account_name text not null,
    subaccount_code text not null, commission_rate numeric(5,2) not null
    default 10.00, created_at timestamptz default now(), updated_at
    timestamptz default now())`
  - `brands.delivery_fee numeric(12,2) not null default 0 check (>= 0)`
  - `brands.payouts_ready boolean not null default false`
  - `getBrandPayout(brandId: string)`, which selects every `brand_payouts`
    column for one brand with `.maybeSingle()`

- [ ] **Step 1: Write the failing pgTAP tests**

Use seed ids: customer Ada `9733860e-d677-4d54-a9ff-eca68b281c86`, brand
Adire House `bfa329ee-bce2-4e3f-a4c7-810674e1ace9`, and brand Ankara & Co
`661b88b3-51bd-41fc-b737-0e453672ef84`. Switch users with `set local role
authenticated; set local request.jwt.claims = '{"sub":"<id>","role":"authenticated"}';`.

```sql
-- authenticated cannot insert orders
select throws_ok($$insert into public.orders (customer_id, total_amount) values ('9733860e-…', 1)$$, '42501');
-- authenticated cannot insert order_items
select throws_ok($$insert into public.order_items (order_id, product_id, brand_id, product_name, unit_price, quantity) values (…)$$, '42501');
-- anon sees no payout rows
select is((select count(*) from public.brand_payouts), 0::bigint);
-- customer sees no payout rows
select is((select count(*) from public.brand_payouts), 0::bigint);
-- brand sees only its own payout row
select results_eq('select brand_id from public.brand_payouts', $$values ('bfa329ee-…'::uuid)$$);
-- brand cannot write payout rows
select throws_ok($$update public.brand_payouts set account_number = '0000000000'$$, '42501');
-- brand cannot flip payouts_ready (no UPDATE policy on brands)
update public.brands set payouts_ready = true where id = '661b88b3-…';
select is((select payouts_ready from public.brands where id = '661b88b3-…'), false);
-- brands has no payout columns
select hasnt_column('public', 'brands', c) from unnest(array['paystack_subaccount_code','payout_bank_code','payout_account_number','payout_account_name','payout_verified','commission_rate']) c;
```

- [ ] **Step 2: Run the tests and see them fail**

Run: `supabase test db`
Expected: FAIL in `01_order_lockdown.test.sql`, because the orders insert
succeeds and `brand_payouts` doesn't exist.

- [ ] **Step 3: Write the migration**

It does the following:
- drops the policies "Customers can create their own orders" and
  "Customers can add items to their own pending orders"
- `revoke insert, update, delete on public.orders, public.order_items from
  anon, authenticated`
- creates `brand_payouts` with RLS and the policy "Payout details visible
  to owning brand or admin", `for select to authenticated using
  ((select auth.uid()) = brand_id or exists (select 1 from public.admins
  where id = (select auth.uid())))`
- `grant select on public.brand_payouts to authenticated` (and nothing
  else)
- drops the six columns from `brands` and adds `delivery_fee` and
  `payouts_ready`

- [ ] **Step 4: Update the seed**

Remove the payout columns and `commission_rate` from the brand `update`
statements in `seed.sql`. Then:
- For the 8 approved brands, add `insert into public.brand_payouts` with
  the same values. `bank_name` is `'Guaranty Trust Bank'` for code `058`.
- Set `payouts_ready = true` for those 8 brands.
- Set `delivery_fee` to alternate between `2500` and `1500`.

- [ ] **Step 5: Reset and run the tests until they pass**

Run: `supabase db reset --local && supabase test db`
Expected: `01_order_lockdown.test.sql .. ok`

- [ ] **Step 6: Regenerate types and fix the TypeScript**

1. Regenerate the types.
2. Update `getBrandProfile`'s select list: drop the six columns and add
   `delivery_fee, payouts_ready`.
3. Add `getBrandPayout`.
4. Fix every compile error.

Run: `npx tsc --noEmit && npm run lint`
Expected: no errors.

- [ ] **Step 7: Commit**

```bash
git add supabase/migrations/*_lock_down_orders_and_move_brand_payouts.sql supabase/tests/01_order_lockdown.test.sql supabase/seed.sql lib/fetches.ts types/ <other fixed files>
git commit -m "Lock down order inserts and move brand payout details to an owner-only table"
```



---

### Task 3: Variants in the cart

**Files:**
- Create: `supabase/migrations/<ts>_wire_variants_into_cart.sql`
- Create: `supabase/tests/02_cart_variants.test.sql`
- Modify: `lib/mutations.ts:110-127` (`toggleCart`)
- Modify: `components/Custom-UI/Buttons/AddToCart.tsx`

**Interfaces:**
- Produces:
  - `public.toggle_cart(_item_id uuid, _quantity integer, _item_type text,
    _variant_id uuid default null) returns text`, which returns `'added'`
    or `'removed'`. It's `SECURITY INVOKER`, executable by `authenticated`
    only.
  - `toggleCart(client: SupabaseClient, item_id: string, quantity: number,
    item_type: string, variant_id?: string | null): Promise<"added" |
    "removed">`
  - `AddToCart` gains the prop `variantId?: string | null`, and its
    in-cart check matches `item_id` and `variant_id`.

- [ ] **Step 1: Write the failing tests**

Create a product with two variants, and a second product with one variant,
inside the test transaction. Act as Ada.

- `same variant twice toggles off`: the first call returns `'added'`, the
  second `'removed'`.
- `two variants make two rows`: the count of Ada's cart rows for the
  product is 2.
- `foreign variant rejected`: `throws_ok(…, 'P0001', 'INVALID_VARIANT')`
- `variant required when product has variants`: `throws_ok(…, 'P0001',
  'VARIANT_REQUIRED')`
- `product without variants needs none`: a product with no variants and a
  null variant returns `'added'`.
- `duplicate pair blocked by index`: a direct `insert` of an existing pair
  raises `23505`.

- [ ] **Step 2: Run and see them fail**

Run: `supabase test db`
Expected: FAIL, because the function signature doesn't exist.

- [ ] **Step 3: Write the migration**

It does the following:
- `drop function public.toggle_cart(uuid, integer, text)`, then creates the
  new 4-argument version. It matches with `variant_id is not distinct from
  _variant_id` and has no `exception when others` wrapper.
- `create unique index cart_user_item_variant_key on public.cart (user_id,
  item_id, variant_id) nulls not distinct`
- re-creates `cart_variant_id_fkey` with `on delete cascade`
- re-creates `order_items_variant_id_fkey` with `on delete set null`
- applies the grants

- [ ] **Step 4: Reset and test until it passes**

Run: `supabase db reset --local && supabase test db`
Expected: `02_cart_variants.test.sql .. ok`. If the seed now violates the
unique index, remove the duplicate cart rows from `seed.sql`.

- [ ] **Step 5: Update `toggleCart` and `AddToCart`, regenerate types,
  and run the checks**

`toggleCart` passes `_variant_id: variant_id ?? null`.

Run: `npx tsc --noEmit && npm run lint`
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add supabase/migrations/*_wire_variants_into_cart.sql supabase/tests/02_cart_variants.test.sql lib/mutations.ts components/Custom-UI/Buttons/AddToCart.tsx types/database.types.ts supabase/seed.sql
git commit -m "Carry product variants through toggle_cart and the cart"
```

---

### Task 4: Order schema, refunds, brand notifications and `create_checkout_order`

**Files:**
- Create: `supabase/migrations/<ts>_add_checkout_orders_and_refunds.sql`
- Create: `supabase/tests/03_create_checkout_order.test.sql`
- Modify: `supabase/seed.sql` (orders with `'cancelled'` become
  `'abandoned'`)
- Modify: `types/database.types.ts`

**Interfaces:**
- Produces, schema:
  - `orders.status in ('pending','paid','abandoned')`; existing
    `cancelled` rows are updated first
  - new `orders` columns: `subtotal_amount numeric`, `delivery_amount
    numeric`, `delivery_by_brand jsonb not null default '{}'` (brand_id to
    naira, safe for customers to read), `amount_paid numeric`, `paid_at
    timestamptz`, `review_reason text` (check against the two values),
    `reviewed_at timestamptz`
  - a unique index on `orders.paystack_reference`
  - `order_split_plans(order_id uuid pk → orders on delete cascade, plan
    jsonb not null, created_at timestamptz default now())`, with RLS on and
    **no policies** (service role only). `plan` is an array of
    `{ brand_id, subaccount_code, commission_rate, items_kobo,
    commission_kobo, delivery_kobo, share_kobo }`.
  - new `order_items` columns: `variant_label text`, `commission_amount
    numeric`, `refund_id uuid → refunds`
  - `payment_splits.delivery_amount numeric not null default 0`
  - `refunds(id uuid pk, order_id → orders, brand_id → brands null, amount
    numeric not null, includes_delivery boolean not null default false,
    brand_share_amount numeric not null default 0, reason text check,
    status text not null default 'to_approve' check, paystack_refund_id
    text, approved_by uuid, approved_at timestamptz, created_at timestamptz
    default now())`
  - an RLS SELECT policy on `refunds` for the order's customer, the brand,
    or an admin
  - a notifications policy "Brands can view their own notifications", `for
    select to authenticated using ((select auth.uid()) = brand_id)`
- Produces, functions (service role only):
  - `public.create_checkout_order(_customer_id uuid, _address jsonb)
    returns jsonb`. It returns `{ order_id, reference, total_kobo, email,
    split: { type:'flat', currency:'NGN', bearer_type:'account',
    subaccounts:[{subaccount, share}] } }`.
  - `public.abandon_order(_order_id uuid) returns void`. It only touches
    `status = 'pending' and review_reason is null`.
  - The constant `max_brands` inside `create_checkout_order` is
    `PAYSTACK_MAX_SPLIT_SUBACCOUNTS` from Task 1.

- [ ] **Step 1: Write the failing tests**

Fixtures, inside the transaction:
- Brand A = Adire House: `delivery_fee 3000`, `brand_payouts.commission_rate
  10`.
- Brand B = Aso-Oke Atelier: `delivery_fee 1500`, rate 10.
- Product PA at ₦30,000 (stock 5) for brand A, and product PB at ₦20,000
  (stock 5) for brand B.
- Clear Ada's cart and add one of each.

Call as `service_role`.

- `worked example`:
  - `total_kobo = 5450000`
  - shares are A `3000000` and B `1950000`
  - `orders.status = 'pending'` and `total_amount = 54500`
  - 2 `order_items`
  - `delivery_by_brand` = `{A: 3000, B: 1500}`
  - `paystack_reference = order_id::text`
- `free shipping waives a brand's fee when all its lines are free`: with PB
  `free_shipping = true`, B's `delivery_kobo = 0` and the total is
  `5300000`.
- `one non-free line keeps the fee`: add a second, non-free B product, and
  B's delivery is `150000`.
- `variant override price and label`: a PA variant M/Black with
  `price_override 25000` gives `unit_price = 25000` and `variant_label = 'M
  / Black'`.
- `out of stock reports available count`: quantity 3 with stock 2 raises
  `'OUT_OF_STOCK:<PA name>:2'`, and the order count is unchanged.
- `brand without payouts refused`: with B `payouts_ready = false`, it
  raises `'NOT_TAKING_ORDERS:Aso-Oke Atelier'`.
- `empty cart refused`: raises `'EMPTY_CART'`.
- `total equals shares plus commission`: with PA at ₦1,999.995 × 3 and rate
  8.56, `total_kobo = sum(share) + sum(commission_kobo)` from
  `order_split_plans.plan`.
- `customers cannot call it`: as Ada, `throws_ok(…, '42501')`.
- `abandon_order only abandons clean pending orders`: pending becomes
  `abandoned`. A paid order and a pending one with a `review_reason` are
  unchanged.
- `customer cannot read split plans`: as Ada, `select count(*) from
  order_split_plans` is `0`.

- [ ] **Step 2: Run and see them fail**

Run: `supabase test db`
Expected: FAIL, because the functions and columns don't exist.

- [ ] **Step 3: Write the migration**

`create_checkout_order` takes cart rows where `item_type = 'product'`,
locks products and variants `for share`, then validates, prices, inserts
the order, lines and split plan, and returns the payload.

- [ ] **Step 4: Update the seed, reset and run the tests until they pass**

Run: `supabase db reset --local && supabase test db`
Expected: all files ok.

- [ ] **Step 5: Regenerate types, run `npx tsc --noEmit`, and commit**

```bash
git add supabase/migrations/*_add_checkout_orders_and_refunds.sql supabase/tests/03_create_checkout_order.test.sql supabase/seed.sql types/database.types.ts
git commit -m "Add server-side order creation, split plans, refunds and brand notifications"
```

---

### Task 5: `confirm_order_payment` and admin review functions

**Files:**
- Create: `supabase/migrations/<ts>_add_confirm_order_payment.sql`
- Create: `supabase/tests/04_confirm_order_payment.test.sql`

**Interfaces:**
- Produces (service role only):
  - `public.confirm_order_payment(_reference text, _amount_kobo bigint,
    _currency text, _paid_at timestamptz) returns text`. It returns one of
    `'paid'`, `'already_paid'`, `'mismatch'` or `'not_found'`.
  - `public.create_admin_review_refund(_order_id uuid) returns uuid` (the
    refund id). It sets `reviewed_at = now()`.
  - `public.mark_order_reviewed(_order_id uuid) returns void`
  - `public.set_refund_status(_refund_id uuid, _status text,
    _paystack_refund_id text default null, _approved_by uuid default null)
    returns void`. On `'refunded'` it notifies the customer. On
    `'processing'` it sets `approved_by` and `approved_at`.
- Notifications written:
  - to the customer (`user_id`): type `order_paid`, title "Order
    confirmed"
  - to each brand (`brand_id`, `user_id` null): type `new_order`, title
    "New order"
  - for each sold-out line, to the customer: type `item_sold_out`, title
    "An item sold out"

- [ ] **Step 1: Write the failing tests**

Use the Task 4 fixtures, then call `create_checkout_order` to get an order.

- `first confirmation pays`:
  - returns `'paid'`
  - PA and PB stock is `4`
  - 2 `payment_splits`, with net `30000` and `19500` and delivery `3000`
    and `1500`
  - `amount_paid = 54500`
  - Ada's PA and PB cart rows are gone
  - 1 customer notification and 2 brand notifications
- `second confirmation is a no-op`: returns `'already_paid'`, stock is
  still `4`, and there are still 2 splits.
- `wrong amount is held for review`: `5449900` returns `'mismatch'`, the
  status stays `pending`, `review_reason = 'amount_mismatch'` and
  `amount_paid = 54499`.
- `wrong currency is held for review`: `'USD'` returns `'mismatch'`.
- `sold out between checkout and payment`:
  - set PB stock to `0` before confirming
  - the order is `paid` and the PB line is `cancelled`
  - one `refunds` row: `reason 'sold_out'`, `status 'to_approve'`, `amount
    21500`, `includes_delivery true`
  - PB stock is still `0`
- `abandoned then paid is flagged`: `abandon_order`, then confirm, returns
  `'paid'` with `review_reason = 'paid_after_replaced'`.
- `unordered cart rows survive`: a cart row added after checkout is still
  there after confirmation.
- `splits use the checkout-time subaccount`: change brand A's
  `brand_payouts.subaccount_code` after checkout, and the split still
  carries the original code.
- `unknown reference`: returns `'not_found'`.
- `customers cannot call it`: `throws_ok(…, '42501')`.
- `review refund for a duplicate order`:
  - on a `paid_after_replaced` order, `create_admin_review_refund` creates
    a refund with `amount = amount_paid` and `reason 'payment_review'`
  - lines are `cancelled`, stock is restored to `5`, and `reviewed_at` is
    set
- `set_refund_status to refunded notifies the customer`: one new
  notification.

- [ ] **Step 2: Run and see them fail**

Run: `supabase test db`
Expected: FAIL.

- [ ] **Step 3: Write the migration**

Lock with `select … for update` on `orders where paystack_reference =
_reference`.

Reduce stock with `update … set stock_quantity = stock_quantity - q where
id = … and stock_quantity >= q`. Use `GET DIAGNOSTICS` row count `= 0` to
cancel the line instead.

Delete cart rows `where user_id = customer and (item_id, variant_id) is
not distinct from` an ordered pair.

- [ ] **Step 4: Reset and test until it passes**

Run: `supabase db reset --local && supabase test db`
Expected: all files ok.

- [ ] **Step 5: Regenerate types and commit**

```bash
git add supabase/migrations/*_add_confirm_order_payment.sql supabase/tests/04_confirm_order_payment.test.sql types/database.types.ts
git commit -m "Confirm Paystack payments exactly once in one transaction"
```

---

### Task 6: Brand order actions and delivery fee

**Files:**
- Create: `supabase/migrations/<ts>_add_brand_order_actions.sql`
- Create: `supabase/tests/05_brand_order_actions.test.sql`
- Modify: `lib/mutations.ts`

**Interfaces:**
- Produces (executable by `authenticated`, with ownership checked inside):
  - `public.update_order_item_status(_item_id uuid, _status text) returns
    void`. It allows `pending → shipped → delivered` on paid orders, for
    the owning brand only. `shipped` notifies the customer (type
    `item_shipped`).
  - `public.cancel_order_items(_item_ids uuid[]) returns uuid` (the refund
    id). Every line must be in the same order, owned by the caller and
    `pending`. The refund amount is the sum of `unit_price * quantity`,
    plus the brand's delivery fee from `delivery_by_brand` when no
    non-cancelled line of that brand is left. `brand_share_amount` is the
    sum of `vendor_amount`, plus the delivery fee when it's included. It
    notifies the customer (type `item_cancelled`).
  - `public.set_brand_delivery_fee(_fee numeric) returns void`
  - In `lib/mutations.ts`:
    - `updateOrderItemStatus(client, itemId: string, status: "shipped" |
      "delivered"): Promise<void>`
    - `cancelOrderItems(client, itemIds: string[]): Promise<string>`
    - `setBrandDeliveryFee(client, fee: number): Promise<void>`

- [ ] **Step 1: Write the failing tests**

Start from a confirmed Task 5 order.

- `brand ships then delivers`: as A, pending → shipped → delivered
  succeeds, and the customer gets an `item_shipped` notification.
- `no skipping or going back`: delivered → shipped raises
  `'INVALID_TRANSITION'`, and pending → delivered raises
  `'INVALID_TRANSITION'`.
- `other brand cannot touch the line`: as B on A's line raises
  `'NOT_ALLOWED'`.
- `cannot ship an unpaid order`: raises `'NOT_ALLOWED'`.
- `cancelling one of two lines keeps delivery`: B with two lines, cancel
  one, gives a refund amount equal to that line's total and
  `includes_delivery = false`.
- `cancelling the last line refunds delivery`: the amount is the line total
  plus `1500`, and `includes_delivery = true`.
- `shipped lines cannot be cancelled`: raises `'ALREADY_SHIPPED'`.
- `lines from two orders refused`: raises `'MIXED_ORDERS'`.
- `customer reads own refund, other brand cannot`: the customer's count is
  `1`, and B's count of A's refund is `0`.
- `delivery fee`: Ada calling `set_brand_delivery_fee(1000)` raises
  `'NOT_ALLOWED'`. A calling it with `-1` raises `'INVALID_FEE'`. A calling
  it with `2000` sets `brands.delivery_fee = 2000`.

- [ ] **Step 2: Run and see them fail**

Run: `supabase test db`

- [ ] **Step 3: Write the migration and the three mutations**

- [ ] **Step 4: Reset and run the tests, then the TypeScript checks**

Run: `supabase db reset --local && supabase test db && npx tsc --noEmit`
Expected: all files ok, and no type errors.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/*_add_brand_order_actions.sql supabase/tests/05_brand_order_actions.test.sql lib/mutations.ts types/database.types.ts
git commit -m "Let brands ship, deliver or cancel order lines and set their delivery fee"
```

---

### Task 7: Paystack client, route guards and the proxy fix

**Files:**
- Create: `lib/paystack.ts` (`import "server-only"`)
- Create: `lib/paystack-signature.ts` (only `node:crypto`, so a scratch
  script can import it)
- Create: `lib/auth/route-guards.ts` (`import "server-only"`)
- Modify: `lib/supabase/proxy.ts` (before the role redirects, around line
  48)
- Modify: `lib/supabase/service.ts` (read `SUPABASE_SECRET_KEY`, and say
  so in the error message)

**Interfaces:**
- Produces, in `lib/paystack.ts`:
  - `class PaystackError extends Error { status: number; paystackMessage:
    string }`
  - `type PaystackSplit = { type: "flat"; currency: "NGN"; bearer_type:
    "account"; subaccounts: { subaccount: string; share: number }[] }`
  - `initializeTransaction(input: { email: string; amountKobo: number;
    reference: string; callbackUrl: string; split: PaystackSplit;
    metadata: { order_id: string } }): Promise<{ authorizationUrl: string;
    reference: string }>`
  - `verifyTransaction(reference: string): Promise<{ status: string;
    amountKobo: number; currency: string; paidAt: string | null;
    reference: string }>`
  - `listBanks(): Promise<{ name: string; code: string }[]>` (active NGN
    banks, revalidated every 86400 seconds)
  - `resolveAccount(accountNumber: string, bankCode: string): Promise<{
    accountName: string }>`
  - `createSubaccount(input: { businessName: string; bankCode: string;
    accountNumber: string; percentageCharge: number }): Promise<{
    subaccountCode: string }>`
  - `updateSubaccount(code: string, input: same as createSubaccount):
    Promise<void>`
  - `createRefund(input: { reference: string; amountKobo: number }):
    Promise<{ refundId: string; status: string }>`. `refundId` is the field
    Task 1 found the refund webhook carries.
- Produces, in `lib/paystack-signature.ts`:
  - `isValidPaystackSignature(rawBody: string, signature: string | null,
    secret: string): boolean`. HMAC-SHA512 hex compared with
    `timingSafeEqual`, or the algorithm Task 1 confirmed.
- Produces, in `lib/auth/route-guards.ts` (each returns a `Response` with
  401 or 403 on failure):
  - `requireCustomer(): Promise<{ user: User; supabase } | Response>`
  - `requireBrand(): Promise<{ user: User; supabase } | Response>`
  - `requireAdmin(): Promise<{ user: User; supabase } | Response>`

  They use `createClient()` from `lib/supabase/server.ts`,
  `supabase.auth.getUser()` and `getUserRole()`. The admin check queries
  `admins` the same way `lib/supabase/proxy.ts:60` does.

- [ ] **Step 1: Check the signature function with a scratch script**

Write a scratch script in the session scratchpad (never committed). It
signs `'{"event":"charge.success"}'` with the secret `"test_secret"` and
asserts `true` for the correct hex, `false` for one changed character, and
`false` for `null`.

Run: `node <scratchpad>/check-signature.mts`
Expected: FAIL (the module is missing).

- [ ] **Step 2: Implement `lib/paystack-signature.ts` and run again**

Expected: prints `ok`.

- [ ] **Step 3: Implement `lib/paystack.ts` and `lib/auth/route-guards.ts`**

- [ ] **Step 4: Fix the proxy, and switch the service client to
  `SUPABASE_SECRET_KEY`**

In `updateSession`, return `supabaseResponse` before any role redirect
when `url.pathname.startsWith("/api/")`. Keep the session refresh.

- [ ] **Step 5: Run the checks**

Run: `npx tsc --noEmit && npm run lint`
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add lib/paystack.ts lib/paystack-signature.ts lib/auth/route-guards.ts lib/supabase/proxy.ts lib/supabase/service.ts
git commit -m "Add the Paystack API client and route guards, and stop redirecting API calls"
```

---

### Task 8: Brand payouts (Settings → Payments)

**Files:**
- Create: `app/api/paystack/banks/route.ts` (GET, `requireBrand`)
- Create: `app/api/brand/payouts/resolve/route.ts` (POST)
- Create: `app/api/brand/payouts/route.ts` (POST)
- Create: `app/brand-dashboard/settings/payments-section.tsx`
- Modify: `app/brand-dashboard/settings/page.tsx` (replace the empty
  Payments heading block)

**Interfaces:**
- Consumes: from Task 7, `listBanks`, `resolveAccount`, `createSubaccount`,
  `updateSubaccount` and `requireBrand`. From Task 2, `getBrandPayout`.
  From Task 6, `setBrandDeliveryFee`.
- Produces:
  - `GET /api/paystack/banks` returns `{ banks: { name, code }[] }`
  - `POST /api/brand/payouts/resolve` takes `{ bankCode: string,
    accountNumber: string }`, where the account number matches
    `^\d{10}$`. It returns `{ accountName }`, or 422 with `{ error }`. It's
    rate-limited to 10 calls per 10 minutes per user via `checkRateLimit`.
  - `POST /api/brand/payouts` takes the same body. It resolves the account
    again on the server, gets the bank name from `listBanks`, and calls
    `updateSubaccount` if a `brand_payouts` row exists, or
    `createSubaccount` otherwise (with `businessName = brands.name` and
    `percentageCharge = commission_rate` or 10). It upserts `brand_payouts`
    and sets `brands.payouts_ready = true` with the service-role client. It
    returns `{ bankName, accountName, accountLast4 }`.

- [ ] **Step 1: Implement the three routes**

- [ ] **Step 2: Check an unauthenticated call is refused, not redirected**

Run `npm run dev`, then `curl -s -o /dev/null -w "%{http_code}"
localhost:3000/api/paystack/banks`.
Expected: `401`.

- [ ] **Step 3: Build `payments-section.tsx`**

Not connected:
- a bank select, filled from `/api/paystack/banks` with TanStack
  `useQuery`
- a 10-digit account number field
- a "Check account" button, which shows the resolved name
- a "Save bank account" button

Connected:
- bank name, `•••• 1234` and the account name, with a "Change" button

Always:
- a delivery fee field (naira, 0–100,000) with "Save"
- the read-only copy "Drape keeps {rate}% of each item's price. Delivery
  fees go to you in full."

- [ ] **Step 4: Check it by hand against the local stack**

Sign in as `adirehouse@example.com` with `password123`, then open Settings
→ Payments. Change the bank to a test account that resolves (from Task 1)
and save.
Expected: SQL `select subaccount_code from brand_payouts where brand_id =
'bfa329ee-…'` returns a real `ACCT_` code from Paystack.

- [ ] **Step 5: Run the checks and commit**

Run: `npx tsc --noEmit && npm run lint`

```bash
git add app/api/paystack/banks app/api/brand/payouts app/brand-dashboard/settings
git commit -m "Let brands connect a payout bank account and set their delivery fee"
```

---

### Task 9: Variants in the brand product form, product page, cart drawer and Butler

**Files:**
- Create: `app/brand-dashboard/products/variants-input.tsx`
- Modify: `app/brand-dashboard/products/product-form.tsx`, `products/new/page.tsx`, `products/[slugAndId]/page.tsx`
- Create: `app/shop/[slugAndId]/variant-picker.tsx`
- Modify: `app/shop/[slugAndId]/page.tsx`
- Modify: `components/Custom-UI/Cards/CartItemCard.tsx`, `components/Custom-UI/Buttons/CartDrawerTrigger.tsx`, `app/cart/page.tsx` (labels only; checkout comes in Task 10)
- Modify: `app/api/chat/tools.ts:24` (stock)
- Modify: `lib/fetches.ts`, `lib/mutations.ts`

**Interfaces:**
- Consumes: from Task 3, `AddToCart` with `variantId`.
- Produces:
  - `type VariantInput = { id?: string; size: string | null; color: string
    | null; sku: string | null; stock_quantity: number; price_override:
    number | null }`
  - `getProductVariants(productId: string)` and `getVariantsByIds(ids:
    string[])` in `lib/fetches.ts`
  - `saveProductVariants(client, productId: string, rows: VariantInput[]):
    Promise<void>` in `lib/mutations.ts`. It deletes the product's
    variants that aren't in `rows`, then upserts the rows.
  - `variantLabel(v: { size: string | null; color: string | null }):
    string` in `lib/utils.ts`, joining with `" / "`

- [ ] **Step 1: Build the variants editor**

Rows with size, colour, SKU, stock and price override, plus "Add variant"
and remove. `product-form.tsx` calls `saveProductVariants` after the
product saves, and the edit page loads the existing variants.

- [ ] **Step 2: Build the product page picker**

Size and colour chips. A combination with stock 0 is disabled. The price
and stock show for the selection. `AddToCart` stays disabled with the
tooltip "Choose a size" until a variant is picked. If the brand's
`payouts_ready` is false, the button is replaced by the text "Not taking
orders yet". The stock badge shows the selected variant's stock, or the
sum of all variants before one is picked.

- [ ] **Step 3: Show variant labels in the cart**

The cart drawer and cart page show the variant label (from
`getVariantsByIds`) under the product name, and the price uses
`price_override` when it's set.

- [ ] **Step 4: Fix Butler's stock**

Butler's product search selects `product_variants(stock_quantity)` and
reports their sum when any variants exist.

- [ ] **Step 5: Check it by hand**

As Adire House, add sizes S and M to a product. As Ada, add both sizes.
Expected: SQL `select count(*) from cart where user_id = '9733860e-…' and
item_id = '<product>'` returns `2`, and the cart shows both with labels.

- [ ] **Step 6: Run the checks and commit**

Run: `npx tsc --noEmit && npm run lint`

```bash
git add app/brand-dashboard/products app/shop components/Custom-UI lib app/cart/page.tsx app/api/chat/tools.ts
git commit -m "Add size and colour variants to products, the product page and the cart"
```

---

### Task 10: Checkout (route, callback and cart UI)

**Files:**
- Create: `lib/checkout.ts` (shared by client and server, no
  `server-only`)
- Create: `app/api/checkout/route.ts`
- Create: `app/api/checkout/callback/route.ts`
- Create: `app/cart/checkout-panel.tsx`, `app/cart/brand-group.tsx`
- Modify: `app/cart/page.tsx`, `lib/fetches.ts`

**Interfaces:**
- Consumes: from Task 4, `create_checkout_order` and `abandon_order`. From
  Task 5, `confirm_order_payment`. From Task 7, `initializeTransaction`,
  `verifyTransaction`, `requireCustomer` and `createServiceRoleClient`.
- Produces, in `lib/checkout.ts`:
  - `NIGERIAN_STATES` (36 states and "Federal Capital Territory", as
    `const`)
  - `shippingAddressSchema` (zod):
    - `fullName` 2–120 characters
    - `phone` matching `^\+?[0-9 ]{7,20}$`
    - `street` 3–200 characters
    - `city` 2–80 characters
    - `state` from the enum
    - `notes` up to 300 characters, optional
  - `type ShippingAddress`
  - `checkoutErrorMessage(raw: string): string`, which maps codes to
    exactly this copy:
    - `EMPTY_CART`: "Your cart is empty."
    - `OUT_OF_STOCK:<name>:0`: "<name> is out of stock."
    - `OUT_OF_STOCK:<name>:<n>`: "Only <n> of <name> left. Lower the
      quantity to continue."
    - `NOT_TAKING_ORDERS:<brand>`: "<brand> isn't taking orders yet.
      Remove their items to continue."
    - `TOO_MANY_BRANDS:<max>`: "You can buy from up to <max> brands in one
      order. Move some items to a second order."
    - `INVALID_VARIANT` and `VARIANT_REQUIRED`: "One of your items needs a
      size or colour. Remove it and add it again from its page."
    - anything else: "Checkout didn't go through. Please try again."
- Produces, the routes:
  - `POST /api/checkout` takes `{ address: ShippingAddress }`. It returns
    `{ url }` (go to Paystack), `{ redirect }` (an earlier payment went
    through: `/orders/<id>?checkout=earlier`), or 4xx with `{ error }`,
    already turned into copy.
  - `GET /api/checkout/callback?reference=…` redirects to
    `/orders/<id>?checkout=success`, or to `/cart?payment=incomplete`.
- Produces, in `lib/fetches.ts`:
  - `getBrandsByIds(ids)`, selecting `id, name, delivery_fee,
    payouts_ready`
  - `getUnfinishedOrder(customerId)`: the newest `pending` order with
    `review_reason is null`, selecting `id, created_at`, with
    `.maybeSingle()`

- [ ] **Step 1: Implement `lib/checkout.ts`**

- [ ] **Step 2: Implement `POST /api/checkout`**

In order:
1. `requireCustomer`, then parse the address.
2. With the service-role client, find any unfinished order and
   `verifyTransaction(reference)`. If it succeeded, call
   `confirm_order_payment` and return `{ redirect }`. Otherwise call
   `abandon_order`. A 404 from Paystack counts as not paid.
3. Call `create_checkout_order(user.id, address)`. A database error goes
   back as 409 with `checkoutErrorMessage(message)`.
4. `initializeTransaction` with `callbackUrl = new
   URL("/api/checkout/callback", request.nextUrl.origin).toString()`. Use
   the request's own origin, not `NEXT_PUBLIC_SITE_URL`: `.env.local` sets
   that to the production site, and nothing overrides it in local dev, so
   local test payments would send customers to production. On a
   `PaystackError`, call `abandon_order` and return 502 with the fallback
   copy.

- [ ] **Step 3: Implement `GET /api/checkout/callback`**

`verifyTransaction`. When `status === "success"`, call
`confirm_order_payment(reference, amountKobo, currency, paidAt)` and look
up the order id by reference. Any other result redirects to the cart.

- [ ] **Step 4: Build the cart UI**

- **Brand groups:** lines are grouped by brand. Each group has a delivery
  row: ₦0 and the word "Free" when all its lines are free shipping.
- **Brands not taking orders:** their groups are dimmed with "Not taking
  orders yet" and left out of the total.
- **Address form:** `checkout-panel.tsx` uses react-hook-form with the zod
  resolver, prefilled from the customer profile (`display_name` and
  `phone_no`).
- **Totals and Pay:** subtotal, delivery and total, then "Pay with
  Paystack" (disabled while pending), which sends the browser to `url` or
  `redirect`.
- **Unfinished order:** shows "You started paying for these on {date} but
  didn't finish."
- **`?payment=incomplete`:** shows "Payment wasn't completed. Your cart is
  still here."
- **Errors** show inline above the button.

- [ ] **Step 5: Check it by hand against the local stack with the test
  key**

As Ada with two brands in the cart, press Pay.
Expected: the browser lands on `checkout.paystack.com`, and SQL shows one
`pending` order with its split plan.

- [ ] **Step 6: Run the checks and commit**

Run: `npx tsc --noEmit && npm run lint`

```bash
git add lib/checkout.ts lib/fetches.ts app/api/checkout app/cart
git commit -m "Build Paystack checkout from the cart with server-side pricing"
```

---

### Task 11: Paystack webhook

**Files:**
- Create: `app/api/paystack/webhook/route.ts`

**Interfaces:**
- Consumes: from Task 7, `isValidPaystackSignature`, `verifyTransaction`
  and `createServiceRoleClient`. From Task 5, `confirm_order_payment` and
  `set_refund_status`.
- Produces: `POST /api/paystack/webhook`, which returns 401 for a bad
  signature, 500 when the database call fails (so Paystack retries), and
  200 otherwise.

- [ ] **Step 1: Implement the route**

1. `const raw = await request.text()`, then check the signature with the
   header from Task 1.
2. `charge.success`: `verifyTransaction(data.reference)`. On `"success"`,
   call `confirm_order_payment`.
3. The refund events from Task 1: find the refund by
   `paystack_refund_id`, then call `set_refund_status` with `'refunded'`
   or `'failed'`.
4. Log only the event name, the reference and the result. No payload or
   customer data.

- [ ] **Step 2: Check the signature path locally**

With `npm run dev`, load `.env.local` into the environment.

- `curl -X POST localhost:3000/api/paystack/webhook -d '{}' -H
  'x-paystack-signature: bad'`. Expected: `401`.
- The same body, signed with `$PAYSTACK_SECRET_KEY` using `openssl dgst
  -sha512 -hmac`, with event `"ping"`. Expected: `200`.

- [ ] **Step 3: Run the checks and commit**

Run: `npx tsc --noEmit && npm run lint`

```bash
git add app/api/paystack/webhook
git commit -m "Confirm payments and refunds from signed Paystack webhooks"
```

---

### Task 12: Customer orders and brand notifications

**Files:**
- Create: `app/orders/page.tsx`
- Modify: `app/orders/[id]/page.tsx`
- Modify: `components/Custom-UI/Sidebars/AppSidebar.tsx:100` (add "Your
  orders")
- Modify: `lib/fetches.ts` (`getOrder`, `getCustomerOrders`,
  `getNotifications`)
- Modify: `hooks/use-user-info.tsx` (realtime filter by `brand_id` for
  brand accounts)
- Modify: the brand-dashboard header, only if it doesn't already render
  `NotificationsDrawerTrigger`

**Interfaces:**
- Produces:
  - `getCustomerOrders(customerId)`: paid orders, newest first, with
    `order_items(id, product_name, variant_label, quantity, status)`
  - `getOrder(orderId)` selects `*, order_items(*), refunds(*)`
  - `getNotifications(userId, isBrand: boolean)` filters on `brand_id`
    when `isBrand` is true, otherwise on `user_id`

- [ ] **Step 1: Build the orders list and update the order page**

`/orders` lists orders with the date, item count, total and a summary of
line statuses, linking to `/orders/[id]`.

`/orders/[id]`:
- ₦ everywhere, variant labels, and a delivery row per brand from
  `delivery_by_brand`
- a status badge per line, and refunds with their status
- When pending with `?checkout=success`, it refetches every 3 seconds for
  30 seconds, then shows "We're confirming your payment. This can take a
  minute."
- `?checkout=earlier` shows "Your earlier payment went through".

- [ ] **Step 2: Let brands receive notifications**

Filter brand notifications on `brand_id`, in both the fetch and the
realtime subscription, so brands see `new_order` notifications.

- [ ] **Step 3: Check it by hand**

Confirm a local order with `confirm_order_payment` through `psql` as
service role.
Expected: Ada sees it in `/orders` with a notification. Adire House sees
the "New order" notification.

- [ ] **Step 4: Run the checks and commit**

Run: `npx tsc --noEmit && npm run lint`

```bash
git add app/orders components/Custom-UI/Sidebars/AppSidebar.tsx lib/fetches.ts hooks/use-user-info.tsx <brand header if changed>
git commit -m "Add a customer orders list and send order notifications to brands"
```

---

### Task 13: Brand orders page

**Files:**
- Modify: `app/brand-dashboard/orders/page.tsx`
- Modify: `lib/fetches.ts` (`getBrandOrderItems`)

**Interfaces:**
- Consumes: from Task 6, `updateOrderItemStatus` and `cancelOrderItems`.
- Produces: `getBrandOrderItems(brandId)` selects `*, orders!inner(id,
  status, created_at, shipping_address, delivery_by_brand)`, filtered to
  `orders.status = 'paid'`.

- [ ] **Step 1: Rebuild the page**

- Lines are grouped by order, showing the date, the address, and each line
  with its variant label, quantity and "You receive {vendor_amount}".
- The brand's delivery fee for the order.
- A line status badge, plus the actions "Mark shipped", "Mark delivered"
  and "Can't fulfil". "Can't fulfil" opens an `AlertDialog`: "Cancel this
  item? The customer will be refunded once Drape approves it."
- The "Paid out" badge is removed.

- [ ] **Step 2: Check it by hand**

As Adire House on the Task 12 order, mark it shipped and then delivered.
Then cancel a line on a second order.
Expected: SQL shows the line statuses and one `refunds` row with `status
'to_approve'`.

- [ ] **Step 3: Run the checks and commit**

Run: `npx tsc --noEmit && npm run lint`

```bash
git add app/brand-dashboard/orders lib/fetches.ts
git commit -m "Let brands ship, deliver and cancel order lines from their orders page"
```

---

### Task 14: Admin "Needs attention" and refunds

**Files:**
- Create: `lib/refunds.ts` (`import "server-only"`)
- Create: `app/api/admin/refunds/[id]/approve/route.ts`
- Create: `app/api/admin/orders/[id]/refund/route.ts`
- Create: `app/api/admin/orders/[id]/reviewed/route.ts`
- Create: `app/admin/needs-attention.tsx`
- Modify: `app/admin/page.tsx`, `app/admin/orders/page.tsx`, `lib/fetches.ts`

**Interfaces:**
- Consumes: from Task 7, `createRefund` and `requireAdmin`. From Task 5,
  `create_admin_review_refund`, `mark_order_reviewed` and
  `set_refund_status`.
- Produces:
  - `approveRefund(refundId: string, adminId: string): Promise<void>` in
    `lib/refunds.ts`. It loads the refund and the order's reference, calls
    `createRefund({ reference, amountKobo: round(amount * 100) })`, then
    `set_refund_status(id, 'processing', refundId, adminId)`.
  - `POST /api/admin/refunds/[id]/approve` returns `{ ok: true }`, or 502
    with `{ error }`
  - `POST /api/admin/orders/[id]/refund` calls `create_admin_review_refund`
    and then `approveRefund`
  - `POST /api/admin/orders/[id]/reviewed` calls `mark_order_reviewed`
  - In `lib/fetches.ts`:
    - `getRefundsToApprove()`: status `to_approve` or `failed`, with
      `orders(paystack_reference, customers(display_name))` and
      `brands(name)`
    - `getOrdersNeedingReview()`: `review_reason is not null and
      reviewed_at is null`

- [ ] **Step 1: Implement `lib/refunds.ts` and the three routes**

- [ ] **Step 2: Build the "Needs attention" panel**

It goes at the top of `/admin`. When empty it shows "Nothing needs your
attention."

- **"Refunds to approve" rows:** customer, brand, amount, reason, and
  "Approve refund".
- **"Payments to check" rows:** customer, "Paystack received ₦X, order
  expected ₦Y" (or "Paid after the customer started a new checkout"), with
  "Refund in full" and "Mark as fine".

- [ ] **Step 3: Add badges to admin orders**

`/admin/orders` shows:
- "Needs review" when `review_reason` is set and `reviewed_at` isn't
- "Not completed" when the order is pending and older than 24 hours
- "Abandoned" for abandoned orders

- [ ] **Step 4: Check it by hand**

As `admin@example.com`, approve the Task 13 refund.
Expected: the refund goes to `processing` with a `paystack_refund_id`.
That needs a real paid test transaction; until Task 15, a 502 with
Paystack's message is the expected result.

- [ ] **Step 5: Run the checks and commit**

Run: `npx tsc --noEmit && npm run lint`

```bash
git add lib/refunds.ts app/api/admin app/admin lib/fetches.ts
git commit -m "Add the admin Needs attention panel with one-click Paystack refunds"
```

---

### Task 15: End-to-end in Paystack test mode

**Files:**
- Modify: `plan/2026-12-09-paystack-checkout-design.md` (record answers to
  facts 2, 5 and 6)

- [ ] **Step 1: Set up the tunnel**

1. Run `supabase db reset --local`, then `npm run dev`.
2. Run `ngrok http 3000 --url <the user's static ngrok domain>`. Ask the
   user for the domain.
3. Ask the user to set the Paystack test webhook URL to
   `https://<domain>/api/paystack/webhook` in Paystack's dashboard.

- [ ] **Step 2: Connect two brands**

Connect Adire House and Aso-Oke Atelier through Settings → Payments with
test accounts.

- [ ] **Step 3: Pay for a two-brand order**

As Ada, check out with one item from each brand. The user pays with a
Paystack test card, or Claude does in Chrome with permission.
Expected:
- the order is `paid`
- 2 `payment_splits` with the expected nets
- stock reduced once
- the ordered cart rows are gone
- notifications for the customer and both brands
- `verifyTransaction` shows that Drape's remainder equals the commission
  minus the fee (fact 2)

- [ ] **Step 4: Callback without the webhook**

Stop ngrok, pay a second order, and let the callback confirm it.
Expected: `paid` on return.

- [ ] **Step 5: Concurrent duplicate webhook (Review Focus 1)**

Sign a `charge.success` body for the step 4 order with
`$PAYSTACK_SECRET_KEY`, and send it twice in parallel with `curl … &
curl … & wait`.
Expected: both return 200, stock is unchanged, and there are still 2
splits.

- [ ] **Step 6: Unfinished payment**

Start a checkout, close the Paystack tab, return to the cart, and pay
again.
Expected: the first order is `abandoned` and the second is `paid`.

- [ ] **Step 7: Refund**

Brand "Can't fulfil" on one line, then admin approves.
Expected: the refund goes `processing` → `refunded` via the webhook, and
the customer is notified. Record who bore the refund, from the Paystack
dashboard balance and the subaccount settlement (fact 5).

- [ ] **Step 8: Fee-edge order**

Check out a ₦1,500 item with ₦3,000 delivery. Record whether Paystack
accepts the split and what Drape's balance shows (fact 6). If Paystack
refuses it, stop and bring the minimum-order option back to the user.

- [ ] **Step 9: Record the findings and commit**

```bash
git add plan/2026-12-09-paystack-checkout-design.md
git commit -m "Record end-to-end Paystack test findings"
```

---

### Task 16: Build, live rollout and the work sequence

**Files:**
- Modify: `plan/work-sequence.md`

- [ ] **Step 1: Run the full verification**

Run: `npm run build && npm run lint && supabase test db`
Expected: the build succeeds, with no lint errors and all pgTAP files ok.

- [ ] **Step 2: The user pushes the migrations**

Ask the user to run `supabase db push`, which applies Tasks 2–6.

- [ ] **Step 3: Check live with read-only SQL**

Run read-only `execute_sql` checks on project `lizntcmxpepbnqbmmfvk`:
- `pg_policies` for `orders`, `order_items`, `brand_payouts`, `refunds`
  and `notifications`
- `has_function_privilege('authenticated',
  'public.confirm_order_payment(text,bigint,text,timestamptz)', 'execute')
  = false`, and the same for `create_checkout_order`
- `information_schema.columns` shows no payout columns on `brands`
- `has_table_privilege('authenticated', 'public.orders', 'insert') =
  false`

Expected: every check matches the migrations.

- [ ] **Step 4: Final run on a Vercel preview**

Ask the user to add `PAYSTACK_SECRET_KEY` and `SUPABASE_SECRET_KEY` to
Vercel Preview, and confirm before deploying a preview. Point the
Paystack test webhook at the preview URL, with the protection-bypass
parameter if Deployment Protection is on. Run one paid order against
live, then ask the user whether to delete the test rows.

- [ ] **Step 5: Update `plan/work-sequence.md`**

- **Item 4:** tick the five Paystack to-dos, with the commit hashes. Add
  the refund and fee findings.
- **Item 1:** tick "brands exposes payout details" and "Customers can
  create 'paid' orders".
- **"Where things stand":** tick the role migration
  (`20261209102634_store_role_in_app_metadata`, live on 2026-12-09, both
  triggers verified, every user has a `role_id`). Tick the brand contact
  numbers. Tick the payout-fields and order-lockdown items. Tick Paystack
  checkout. Set "Last updated" to the finish date.

- [ ] **Step 6: Commit**

```bash
git add plan/work-sequence.md
git commit -m "Mark Paystack checkout and the order and payout lockdowns done in the work sequence"
```
