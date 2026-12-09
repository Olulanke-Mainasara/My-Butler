# Drape: Paystack checkout, brand payouts and order lockdown

Date: 2026-12-09 · Branch: `feat/paystack-checkout` (from `fix/audit-fixes`) ·
Status: approved by the user on 2026-12-09

## Why

- Drape can't take money. The cart's Checkout button is disabled ("Checkout
  coming soon") since the Stripe routes were removed in `5985407`.
- Two security gaps block checkout (work sequence, item 1):
  - The `orders` INSERT policy only checks `customer_id`, so a customer can
    create an order with any status and total. `order_items` accepts any
    price and allows inserts into orders that aren't pending.
  - Row-level security hides rows, not columns. Anyone can read approved
    brands' `payout_account_number`, `payout_bank_code`,
    `paystack_subaccount_code` and `commission_rate`, and `getBrands()` and
    `getBrand()` select `*`.
- Paystack is decided. Bachs was dropped because it pays only one seller per
  payment; Paystack's multi-split pays every brand in a cart from one payment.

## Goals, non-goals, anti-goals

Goals

- A customer can pay for a cart with items from several brands in one
  Paystack payment. Each brand gets its share in its own bank account, and
  Drape keeps its commission.
- Brands connect a bank account from Settings and set their delivery fee.
- Brands can add size and colour variants, and customers pick one.
- Brands move each order line through shipped and delivered, or cancel it.
  Cancelled lines become refunds that an admin approves.
- Customers can see their orders and come back to a payment they didn't
  finish.

Non-goals (not in this version)

- Delivery fees by zone (Lagos and outside Lagos).
- Reserving stock while a customer pays.
- Customers cancelling their own orders. They contact the brand or Drape, and
  the brand's cancellation starts the refund.
- Tax.
- Email. Custom SMTP isn't set up, so every alert is in-app.
- An admin screen for changing a brand's commission rate. Change it in SQL
  for now.

Anti-goals (a failure even if it works)

- Any price, total or split that comes from the browser.
- An order marked paid twice, stock reduced twice, or a payment half
  recorded.
- A paid order that shows as "pending" because a webhook was late.
- Bank details readable by anyone except the brand and admins.
- Money taken for a product whose brand has nowhere to receive it.

## Decisions made with the user

| Topic | Decision |
| --- | --- |
| Commission | Each brand's commission rate applies to its item subtotal. The default is 10%. |
| Paystack's fee | Drape pays it (`bearer_type: "account"`). Brands get exactly their price minus commission, and customers pay the shelf price. |
| Delivery fee | Each brand sets one fee in Settings. It's ₦0 for that brand in an order when every item it ships is marked free shipping. The fee goes to the brand in full, with no commission. |
| Stock | Reduced only when payment succeeds. Checkout refuses anything already out of stock. If something sells out between checkout and payment, the order is still paid, that line is cancelled, and it goes to the refund list. |
| Refunds | A brand marks lines "can't fulfil", and an admin approves the refund in `/admin`. One click calls Paystack's refund API with the amount already worked out. |
| Where the logic lives | Approach B (below): Next.js routes talk to Paystack, and Postgres functions do the money writes. |
| Flags for the admin | A "Needs attention" panel at the top of the `/admin` overview, plus a "Needs review" badge on `/admin/orders`. |
| Unfinished payments | The cart is where an unfinished payment lives (details under "Unfinished payments"). |
| Orders list | A new "Your orders" page at `/orders`, linked from the profile menu, showing paid orders only. |

## Approaches considered

- **A. Everything in Next.js routes**, using the service-role client. It's
  easy to read, but the steps after "paid" aren't one transaction. A crash
  halfway leaves stock or splits unrecorded, and Paystack's retry skips them
  because the order already says "paid".
- **B. Routes for Paystack, Postgres functions for the money writes.**
  Creating an order and confirming a payment each run as one transaction. A
  repeat webhook does nothing, and a crash rolls back cleanly. **Chosen.**
- **C. Supabase Edge Functions.** Dropped. It adds a second runtime and
  deploy pipeline, and it still needs database functions to be atomic.

Rule of thumb for B: anything that touches the network or the user's login
lives in TypeScript. Anything that changes several tables at once lives in a
SQL function.

## Paystack facts this design relies on

Confirmed from Paystack's official OpenAPI spec
(`github.com/PaystackOSS/openapi`, `dist/paystack.yaml`). paystack.com blocks
automated reads, so the prose docs weren't read.

- `POST /transaction/initialize` takes `email`, `amount` (integer, smallest
  unit, so kobo), `currency`, `reference` ("Only -, ., = and alphanumeric
  characters allowed"), `callback_url`, `metadata` and `split`. It returns
  `authorization_url`, `access_code` and `reference`. A reused reference
  fails with "Duplicate Transaction Reference".
- The `split` object has:
  - `type`: `percentage` or `flat`
  - `subaccounts`: `[{ subaccount, share }]`, where `share` is an integer
  - `currency`
  - `bearer_type`: `subaccount`, `account`, `all-proportional` or `all`
  - `bearer_subaccount`
- `GET /transaction/verify/:reference` returns `status`, `reference`,
  `amount`, `currency`, `fees` and `fees_split`.
- `POST /subaccount` needs `business_name`, `settlement_bank` (bank code),
  `account_number` and `percentage_charge`, and returns a `subaccount_code`.
  `PUT /subaccount/:code` updates one.
- `GET /bank?country=nigeria` lists banks. `GET
  /bank/resolve?account_number=&bank_code=` returns the account name.
- `POST /refund` takes `transaction` (the reference) and an optional partial
  `amount`.

**Confirmed on 2026-12-09** (Task 1), from Paystack's Webhooks, Refunds,
Multi-split and Test Payments pages (read in a browser) and test-mode API
calls:

1. **Webhooks.**
   - Signatures. Two headers can arrive:
     - `x-paystack-signature`: a lowercase hex HMAC-SHA512 (128
       characters) of the raw body, keyed with the secret key, with no
       timestamp. It's sent for as long as the integration has a secret
       key, which Drape always has, because the API needs it.
     - `Paystack-Signature: t=<unix seconds>,v1=<key id>:<hex>` (newer).
       The hex is an HMAC-SHA512 of `t + "." + raw body`, keyed with the
       whole webhook signing secret (`whsec_…`, made on the dashboard
       under Developers → API configuration). Reject when `t` is more than
       300 seconds from the server's clock. There can be several `v1`
       values during a secret rotation, and any match is genuine.
   - **Decided with the user:** when `PAYSTACK_WEBHOOK_SECRET` is set,
     require `Paystack-Signature`, with no fallback, so a replayed event
     can't slip in through the header without a timestamp. When it isn't
     set, verify `x-paystack-signature` with the secret key. Return 401
     when the check fails.
   - The success event is `charge.success`. Its `data` has `reference`,
     `amount`, `status`, `paid_at` and the split's `shares`.
   - Refund events: `refund.pending`, `refund.processing`,
     `refund.needs-attention`, `refund.processed` and `refund.failed`.
     The docs example shows `data` with `status`, `transaction_reference`,
     `refund_reference` and `amount` (a string). Real test-mode events
     (fact 11) also carry `reference` (the refund reference Drape sent) and
     `id` (Paystack's refund id), and their `refund_reference` was null.
   - Retries: in live mode, every 3 minutes for the first 4 tries, then
     hourly for 72 hours. In test mode, hourly for 10 hours, with a
     30-second timeout. Resent events aren't deduplicated, so handlers
     must be idempotent.
   - Webhooks come from 52.31.139.75, 52.49.173.169 and 52.214.14.220.
2. **Refund matching.** `POST /refund` takes an optional `reference` of our
   own: 8 to 64 characters, made of letters, digits, `_` and `-`. It's
   unique per integration and environment, and reusing it returns 409
   without creating a second refund. Drape sends `refunds.id` (a uuid, so
   36 characters) as that reference, stores it in
   `refunds.paystack_refund_id`, and the webhook matches `data.reference`
   (falling back to `data.refund_reference`) against it. A 409 on approve means the refund
   already exists, not that it failed. `refund.failed` credits the amount
   back to Drape's balance. `refund.needs-attention` needs the customer's
   bank details through `POST /refund/retry_with_customer_details/:id`.
   Drape leaves that refund `processing` and handles it in the dashboard.
3. **The main account keeps the rest.** The `charge.success` example shows
   `shares.integration = amount − shares.paystack − sum of subaccount
   shares` (10,000 − 140 − 2,000 = 7,860). With `bearer_type: "account"`
   the fee comes out of Drape's part.
4. **Paystack's fee, and the floor on Drape's part.** Paystack refuses
   `transaction/initialize` with "Merchant share cannot be lower than zero"
   when the main account's part is below the fee. Probed exactly:
   - The fee is 1.5% of the total, plus ₦100 when the total is ₦2,500 or
     more, capped at ₦2,000.
   - For example: ₦2,000 has a ₦30 fee, ₦2,500 has ₦137.50, ₦4,500 has
     ₦167.50 and ₦54,500 has ₦917.50 (`/transaction/verify` showed
     `fees: 91750`). ₦200,000 is capped at ₦2,000.
   - Keeping ₦167.50 on a ₦4,500 order is accepted, and ₦167.49 is
     refused.
   - **Decided with the user:** `create_checkout_order` works out this fee
     (rounding up to the next kobo) and refuses with `ORDER_TOO_SMALL`
     when the total commission is below it. There's no fixed minimum.
5. **Subaccount count.** No limit was found. Initialize accepted splits of
   30, 50 and 100 entries (made by repeating two subaccounts), and
   `/transaction/verify` stored all 30 entries of the 30 split.
   `PAYSTACK_MAX_SPLIT_SUBACCOUNTS` is set to 30, the largest count whose
   stored split was checked. A cart with more brands is refused with
   `TOO_MANY_BRANDS:30`.
6. **Account resolution and subaccounts in test mode.**
   - `GET /bank?country=nigeria` returned all 300 banks in one response.
   - Test mode allows only **3 resolves a day against real banks** ("Test
     mode daily limit of 3 live bank resolves exceeded. Use test bank codes
     001…").
   - Test bank code `001` resolves any 10-digit number (for example
     `0000000000` gives "TEST ACCOUNT 0000000000"). It isn't in the bank
     list, and `POST /subaccount` refuses it ("Account details are
     invalid").
   - `POST /subaccount` works with Zenith `057` and `1000000001` ("QA
     TEST") even after the resolve limit is used up.
   - So in test mode, a full save from Settings → Payments (resolve, then
     create) only works with `057` / `1000000001`, up to 3 times a day.
   - Two test subaccounts exist for local end-to-end runs:
     `ACCT_w7ti349tmpqfeqg` and `ACCT_6pcoxf44nubhsao`.
7. **Refund test cards.** Pay with these to force a refund outcome. A
   payment with any other successful card refunds normally. The numbers are
   on Paystack's Test Payments page.
   - Failed: CVV 180
   - Needs attention: CVV 190

**Confirmed end to end on 2026-12-09** (Task 15): real test-mode payments
from Ada's cart through ngrok, with three paid two-brand orders of ₦74,500
each.

8. **The split, as Paystack paid it.** `/transaction/verify` on a paid
   order shows `shares.paystack 121750`. That's the fee, 1.5% plus ₦100,
   exactly as fact 4 predicts. Each subaccount got exactly its flat share
   with `fees: 0` (2,326,220 and 4,447,680 kobo). Drape's part was
   `original_share 676100` (the commission) minus the fee, so
   `integration 554350`. This confirms fact 3.
9. **`percentage_charge` is ignored with a dynamic split.** Both test
   subaccounts were created with `percentage_charge: 10`, and each still
   received exactly its flat `share`.
10. **Who bears a partial refund: Drape's balance.** A ₦48,500 partial
    refund (one brand's line and its delivery) shows `deducted_amount
    4850000, fully_deducted 1`. The balance ledger has a `Refund` entry of
    −₦48,500 on the main account (₦223,500 → ₦175,000), and nothing touched
    the brand's subaccount. So `refunds.brand_share_amount` (₦44,476.80
    here) is what Drape has to recover from the brand. Caveat: in test mode
    the ledger credits each payment's full amount to the main balance, so
    whether a live settlement to the subaccount is later reduced can't be
    seen here. Check it against the first live refund's settlement.
11. **Refund webhooks echo our reference in `data.reference`.** `POST
    /refund` with `reference = refunds.id` came back as the refund's
    `reference`. Both `refund.pending` and `refund.processed` (sent 12
    minutes later) carried it in `data.reference`, with
    `data.refund_reference: null`. The first build matched on
    `refund_reference`, so it dropped `refund.processed` silently. It's
    fixed, and replaying the captured event moved the refund to `refunded`
    and notified the customer once.
12. **Webhook and callback at the same moment.** On a paid order the
    webhook arrived first (`paid`) and the callback second
    (`already_paid`). Two signed duplicate `charge.success` events sent in
    parallel both returned 200 and `already_paid`. Stock dropped once and
    there were still 2 splits.
13. **The fee-edge order is refused at checkout.** ₦1,500 earrings with
    ₦3,000 delivery get "This order is too small to pay for online. Add more
    items to continue.", and no order is created (fact 4, decided with the
    user).

Paystack has an official MCP server, `@paystack/mcp-server`. It's in public
preview, runs with npx and a test secret key, and the user can install it.

## The design

### Money math

All math is done in **kobo integers inside SQL**. Prices stay in naira
(`numeric`) in the tables, and the conversion is `round(naira * 100)`.

For each brand in the order:

- `items_kobo` = sum of `round(unit_price * 100) * quantity`
- `commission_kobo` = `round(items_kobo * commission_rate / 100)`
- `delivery_kobo` = 0 if every one of the brand's lines is a
  `free_shipping` product, otherwise `round(brands.delivery_fee * 100)`
- `share_kobo` = `items_kobo - commission_kobo + delivery_kobo`

The order total is the sum of all `items_kobo` plus all `delivery_kobo`.
Drape keeps the sum of `commission_kobo` and pays Paystack's fee out of it.
The split sent to Paystack is `{ type: "flat", currency: "NGN", bearer_type:
"account", subaccounts: [{ subaccount, share: share_kobo }, …] }`.

Worked example: brand A sells ₦30,000 with a ₦3,000 delivery fee, and brand
B sells ₦20,000 with ₦1,500. The total is ₦54,500. A's share is ₦30,000 and
B's is ₦19,500. Drape gets ₦5,000 and pays the fee of about ₦917.

### Schema changes

One migration per concern, each created with `supabase migration new`. The
live database is empty (0 brands, products, orders and cart rows), so
nothing needs backfilling.

**1. Payout details move off `brands`.**

- New table `brand_payouts`:
  - `brand_id` (PK, FK `brands` on delete cascade)
  - `bank_code`, `bank_name`, `account_number`, `account_name`
  - `subaccount_code`
  - `commission_rate numeric(5,2) not null default 10.00`
  - `created_at`, `updated_at`
- RLS on `brand_payouts`: SELECT for the owning brand or an admin. There's
  no INSERT, UPDATE or DELETE policy for any client role. Only server routes
  using the service role write to it, after Paystack confirms the account.
- Drop from `brands`: `paystack_subaccount_code`, `payout_bank_code`,
  `payout_account_number`, `payout_account_name`, `payout_verified` and
  `commission_rate`.
- Add two public columns to `brands`:
  - `delivery_fee numeric(12,2) not null default 0 check (delivery_fee >= 0)`
  - `payouts_ready boolean not null default false`, set only by the server
    after a subaccount is created
- Brands have no UPDATE policy today, so neither column can be forged from
  the browser. The delivery fee is changed through a new owner-checked
  `set_brand_delivery_fee` RPC.
- Update `getBrandProfile()` to stop selecting the dropped columns and to
  read `brand_payouts` separately. `getBrands()` and `getBrand()` can keep
  `select *`.

**2. Orders.**

- Drop the policies "Customers can create their own orders" and "Customers
  can add items to their own pending orders". Revoke INSERT, UPDATE and
  DELETE on `orders` and `order_items` from `anon` and `authenticated`.
  Only the database functions below write to them.
- `orders.status`: `pending`, `paid` or `abandoned`. This replaces the old
  `pending`, `paid`, `cancelled` check. Cancellation happens per line.
- New columns on `orders`:
  - `subtotal_amount`, `delivery_amount` (naira)
  - `amount_paid` (naira, from Paystack)
  - `paid_at`
  - `delivery_by_brand jsonb`: each brand's delivery fee in naira. It's
    safe for the customer to read, and it's what the order page shows.
  - `review_reason text` (null, `amount_mismatch` or
    `paid_after_replaced`) and `reviewed_at`
- `paystack_reference` becomes unique. It's the order id, which is a valid
  reference.
- New columns on `order_items`:
  - `variant_id` (exists)
  - `variant_label` (a snapshot such as "M / Black")
  - `commission_amount` and `vendor_amount` (exists), snapshotted per line
  - `refund_id`
  - `status` (exists): `pending`, `shipped`, `delivered` or `cancelled`
- New table `order_split_plans(order_id pk, plan jsonb)`: the exact split
  sent to Paystack, per brand: brand_id, subaccount_code, items,
  commission, delivery, share and the commission rate used. RLS is on with
  no policies, so only the service role can read it. *(Changed while
  planning: customers can read their own `orders` rows, so keeping the plan
  on `orders` would have shown them commission rates and subaccount codes.)*
- New column on `payment_splits`: `delivery_amount`. Rows are written by
  `confirm_order_payment` from `order_split_plans`, so they only ever
  describe money that was actually paid.

**3. Refunds.**

- New table `refunds`:
  - `id`, `order_id`, `brand_id`
  - `amount` (naira)
  - `includes_delivery`
  - `brand_share_amount`: what to recover from the brand if Paystack charges
    refunds to Drape
  - `reason`: `brand_cancelled`, `sold_out` or `payment_review`
  - `status`: `to_approve`, `processing`, `refunded` or `failed`
  - `paystack_refund_id`
  - `approved_by`, `approved_at`, `created_at`
- RLS on `refunds`: SELECT for the customer of the order, the brand and
  admins. No client writes.
- The delivery fee is refunded only when the cancellation leaves no active
  line of that brand in the order.

**4. Variants and cart.**

- `toggle_cart(_item_id, _quantity, _item_type, _variant_id uuid default
  null)` matches on `(user_id, item_id, variant_id)` with `IS NOT DISTINCT
  FROM`. It rejects a variant that doesn't belong to the product, and
  rejects a product that has variants when no variant is given.
- Unique index on `cart (user_id, item_id, variant_id)` with `NULLS NOT
  DISTINCT` (live is Postgres 15, which supports it).
- Stock rule: when a product has variants, its stock is the variant's
  `stock_quantity`, and `products.stock_quantity` is ignored. Otherwise it's
  the product's.
- A variant's price is `price_override` when set, otherwise the product's.
- Deleting a variant shouldn't be blocked by history. Change `cart.variant_id`
  to `on delete cascade` and `order_items.variant_id` to `on delete set
  null`; the line keeps its `variant_label` snapshot.
- Checkout reads only `item_type = 'product'` cart rows. Other cart rows are
  left alone, and the cart already shows only products.

**5. Notifications reach brands.** Today they can't: `notifications.user_id`
references `customers`, and readers filter on `user_id`. Add a SELECT policy
for `auth.uid() = brand_id`, write brand notifications with `brand_id` set,
and make the notification fetch and realtime subscription use `brand_id` for
brand accounts.

### Database functions

All are `SECURITY DEFINER` with `set search_path = ''`.

Callable only by `service_role` (revoke from `public`, `anon` and
`authenticated`):

**`create_checkout_order(_customer_id uuid, _address jsonb)`**

Returns an order id, `total_kobo`, the customer's email and the Paystack split. In
one transaction it:

1. Reads the customer's `product` cart rows.
2. Locks the relevant product and variant rows with `FOR SHARE`.
3. Checks:
   - each product's brand is approved and `payouts_ready`
   - the variant belongs to the product
   - stock is at least the quantity
4. Prices each line, groups lines by brand and computes the money math.
5. Inserts a `pending` order and its lines, with `paystack_reference` = the
   order id.

If anything fails it raises a coded error, such as `OUT_OF_STOCK:<product
name>` or `NOT_TAKING_ORDERS:<brand name>`, and nothing is saved. If
Paystack limits the number of subaccounts in one split (fact 3), the
function also refuses carts with more brands than that, asking the customer
to split the order.

`commission_rate` comes from `brand_payouts`. That row only exists after
payout setup, which checkout requires anyway, so every order has a rate.

**`abandon_order(_order_id uuid)`**

Sets a pending order with no `review_reason` to `abandoned`.

**`confirm_order_payment(_reference text, _amount_kobo bigint, _currency
text, _paid_at timestamptz)`**

In one transaction it:

1. Locks the order with `FOR UPDATE`.
2. Returns `already_paid` if the order is already paid.
3. If the amount or currency differs from the order, records
   `amount_paid`, sets `review_reason = 'amount_mismatch'`, leaves the order
   unpaid and returns `mismatch`. A full refund then uses `amount_paid`.
4. Otherwise marks the order paid. If it was `abandoned`, it also sets
   `review_reason = 'paid_after_replaced'`.
5. For each line, it reduces stock with `UPDATE … SET stock_quantity =
   stock_quantity - q WHERE id = … AND stock_quantity >= q`. If no row
   updates, the line is cancelled and a `sold_out` refund is created.
6. Writes `payment_splits` from `order_split_plans`.
7. Deletes the cart rows matching the ordered product and variant pairs.
8. Notifies the customer and each brand.

Returns `paid`.

**`create_admin_review_refund(_order_id uuid)`**

Creates a full `payment_review` refund for an order with a `review_reason`.
If the order was paid (`paid_after_replaced`), its lines are cancelled and
their stock is put back, since this is a duplicate order, not missing stock.

Callable by `authenticated`, with an owner check inside:

- **`update_order_item_status(_item_id uuid, _status text)`**: the brand
  that owns the line moves it pending → shipped → delivered, only on paid
  orders. Shipping notifies the customer.
- **`cancel_order_items(_item_ids uuid[])`**: the brand that owns every line
  cancels lines that haven't shipped and creates one `brand_cancelled`
  refund with the right amount. It notifies the customer that the item was
  cancelled and a refund is being arranged. Admins see the refund in the
  "Needs attention" panel. Stock isn't restored, because a brand that can't
  fulfil usually doesn't have the item.
- **`set_brand_delivery_fee(_fee numeric)`**: for the calling brand.

### Routes (Next.js App Router)

Read `node_modules/next/dist/docs` for route handlers before writing them.
Paystack calls go through plain `fetch` in a server-only `lib/paystack.ts`,
with no SDK.

**`POST /api/checkout`** (signed-in customer)

1. Validates the address with zod.
2. If the customer has a pending order with no review, verifies its
   reference with Paystack:
   - paid: calls `confirm_order_payment` and returns `{ redirect:
     "/orders/<id>?checkout=earlier" }`
   - not paid: calls `abandon_order`
3. Calls `create_checkout_order`.
4. Initializes the Paystack transaction with the total, reference, `split`,
   `callback_url` = `<site>/api/checkout/callback` and `metadata.order_id`.
   If that fails, it abandons the order and returns an error.
5. Returns the `authorization_url`.

**`GET /api/checkout/callback`**

Paystack appends `reference`. The route verifies the transaction:

- success: calls `confirm_order_payment` and redirects to
  `/orders/<id>?checkout=success`
- otherwise: redirects to `/cart?payment=incomplete`

**`POST /api/paystack/webhook`**

1. Reads the raw body with `request.text()` and checks the signature in
   constant time. On failure it returns 401.
2. On `charge.success`, re-verifies the transaction through the API, then
   calls `confirm_order_payment`.
3. On refund events, updates `refunds.status` and notifies the customer.
4. Returns 200 for anything else.

**Brand payout routes** (signed-in brand):

- **`GET /api/paystack/banks`**: the Nigerian bank list, cached for a day.
- **`POST /api/brand/payouts/resolve`**: takes `{ bank_code,
  account_number }` and returns `{ account_name }`. Rate-limited with
  `lib/rate-limit.ts`.
- **`POST /api/brand/payouts`**: resolves the account again on the server
  (never trusting the name the browser sends). It then creates the
  subaccount, or updates it with `PUT` if one exists, upserts
  `brand_payouts` and sets `brands.payouts_ready = true`.

**Admin routes** (checked against `admins`):

- **`POST /api/admin/refunds/[id]/approve`**: calls `POST /refund` with the
  amount in kobo, then sets `processing` and the `paystack_refund_id`.
- **`POST /api/admin/orders/[id]/refund`**: for "Needs review" orders. It
  calls `create_admin_review_refund`, then approves that refund the same
  way.

**`proxy.ts` must not redirect `/api/*`.** Today a signed-in brand is
redirected away from any path outside `/brand-dashboard`, including API
routes. Keep the session refresh, but skip the role redirects for `/api`.

### Pages and components

**`/cart`**

- Lines are grouped by brand, with variant labels and a delivery row per
  brand.
- Lines from brands that aren't taking orders are greyed out with "Not
  taking orders yet" and left out of the total.
- An address form (name, phone, street, city, state from a list of the 36
  states and the FCT, and delivery notes), prefilled from the profile.
- A "Pay with Paystack" button.
- The note "You started paying for these on … but didn't finish" when an
  unfinished order exists.
- `?payment=incomplete` shows a short message.
- Error codes from checkout become readable messages.

**`/orders`** (new): paid orders, newest first, with each line's status.

**`/orders/[id]`**

- Shows ₦ instead of `$`, plus variant labels, delivery per brand, line
  statuses and refunds.
- When pending with `?checkout=success`, it rechecks every few seconds for
  about 30 seconds before showing "We're confirming your payment".
- `?checkout=earlier` shows "Your earlier payment went through".

**`/shop/[slugAndId]`**

- A size and colour picker when variants exist, with stock and price per
  variant.
- "Not taking orders yet" when the brand isn't `payouts_ready`.

**Cart drawer** (`CartDrawerTrigger`): shows variant labels, the same as the
cart page. Add-to-cart exists only on the product page, so product cards
need no change.

**Butler** (`app/api/chat/tools.ts`): reports stock from
`products.stock_quantity`. For products with variants, it should sum the
variants' stock instead.

**Brand product form:** a variants editor with rows of size, colour, SKU,
stock and price override.

**`/brand-dashboard/settings` → Payments**

- Bank select, account number, and a "Check account" button that shows the
  account name. Confirming creates the subaccount.
- Once connected it shows the bank, the masked account and "Change".
- Delivery fee field.
- The commission rate, read-only.

**`/brand-dashboard/orders`**

- Paid lines grouped by order, with the address, the brand's net amount and
  the line status.
- Actions: "Mark shipped", "Mark delivered", "Can't fulfil" (with a
  confirm step).
- This replaces the broken "Paid out" badge.

**`/admin`**

- A "Needs attention" panel listing:
  - refunds to approve: order, customer, brand, amount and reason, with an
    "Approve refund" button
  - payments to check: the amount Paystack received against what the order
    expected, with a "Refund in full" button

**`/admin/orders`**

- "Needs review" and "Not completed" badges. "Not completed" means pending
  for more than 24 hours, a display rule only.

### Unfinished payments

- The cart is cleared only when payment succeeds, so after closing Paystack
  the items are still in the cart, with the "didn't finish" note.
- Pressing Pay again verifies the old order with Paystack first. If it was
  paid, it's confirmed and the customer is sent to it. If not, it's marked
  `abandoned` and a new order is made from the current cart.
- A payment that lands on an abandoned order is accepted as normal and
  flagged `paid_after_replaced` in the "Needs attention" panel.
- Abandoned and old pending rows stay in the database as a record. No
  cleanup job.

### Environment variables

The user adds the values; they never go into the chat.

| Name | Where | Note |
| --- | --- | --- |
| `PAYSTACK_SECRET_KEY` | `.env.local` (test key, `sk_test_…`); Vercel Preview and Production | Also signs the `x-paystack-signature` webhook header |
| `PAYSTACK_WEBHOOK_SECRET` | optional: `.env.local` (test `whsec_…`); Vercel Preview and Production | Made on the Paystack dashboard under Developers → API configuration. When it's set, the webhook verifies the timestamped `Paystack-Signature` header, and otherwise falls back to `x-paystack-signature` |
| `SUPABASE_SECRET_KEY` | `.env.local` (the live project's `sb_secret_…` key); Vercel Preview and Production | Replaces the legacy `SUPABASE_SERVICE_ROLE_KEY`, which Supabase is retiring. `.env.development.local` holds the local stack's key under the same name, and it overrides `.env.local` during `next dev` |
| `NEXT_PUBLIC_SITE_URL` | exists | Not used for checkout. `callback_url` comes from the request's origin, because this variable points at production even during local dev. Leave the Paystack dashboard's callback URL empty: the per-transaction `callback_url` overrides it. |

No Paystack public key is needed, because checkout redirects to Paystack's
hosted page.

### Testing

- **Migrations:** start Docker Desktop, run `supabase start` and `supabase
  db reset --local` (migrations and `seed.sql`), then exercise each
  function against the seed data with SQL. That covers double confirmation,
  amount mismatch, sold out mid-payment, abandoned-then-paid and checks run
  as the wrong user. Whether these SQL checks become committed test files
  is the user's call, asked during planning.
- **End to end:** `ngrok http 3000` on a fixed ngrok domain, then `next dev`
  against the local stack (`.env.development.local` already points there).
  Set Paystack's test webhook URL to `https://<ngrok domain>/api/paystack/webhook`
  and pay with Paystack test cards. Also run one partial refund to answer
  "who bears a refund".
- **Live:** the user runs `supabase db push`, then read-only `execute_sql`
  checks of policies, functions, grants and columns. Then one run on a
  Vercel preview against live. If Deployment Protection is on, the webhook
  URL needs the protection-bypass parameter.

## Decided after review

- **When Drape's commission doesn't cover Paystack's fee:** ~~accept the
  small loss~~. Task 1 found that Paystack refuses such a split rather than
  charging Drape (fact 4). On 2026-12-09 the user chose an exact check
  instead of a fixed minimum. `create_checkout_order` works out the fee and
  raises `ORDER_TOO_SMALL` when the total commission is below it. The cart
  shows "This order is too small to pay for online. Add more items to
  continue." Example: ₦1,500 earrings with ₦3,000 delivery leave Drape ₦150
  against a ₦167.50 fee, so checkout refuses them.
- **Webhook signatures:** on 2026-12-09 the user chose to verify the newer
  `Paystack-Signature` when `PAYSTACK_WEBHOOK_SECRET` is set, and fall back
  to `x-paystack-signature` (fact 1).
- **Paystack MCP server:** `@paystack/mcp-server` 0.0.5 has two tools,
  `get_paystack_operation` (reads the same OpenAPI spec) and
  `make_paystack_request` (test-mode API calls). It can't confirm webhook
  facts, because the spec doesn't cover webhooks. Those need the docs.

## Left to the builder

- Exact component layout and copy, following the existing design (flat
  colour, no gradients).
- Error code names and their messages.
- Caching of the bank list.
- How the SQL checks are organised.
