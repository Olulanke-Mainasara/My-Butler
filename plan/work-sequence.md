# Drape — Work Sequence

Living plan tracking the priority order for hardening the app before onboarding
real brands and customers. Created 2026-07-29 from an architecture review of
the codebase as of commit `f662822`.

Status legend: `[ ]` not started · `[~]` in progress · `[x]` done · `[!]` blocked

Last updated 2026-12-09, after the Paystack checkout build on branch
`feat/paystack-checkout` (plan: `plan/2026-12-09-paystack-checkout-plan.md`,
design: `plan/2026-12-09-paystack-checkout-design.md`). Earlier: a
full-project audit on 2026-12-08 (fixes in commits `b18d74c` and `25005bb`
on branch `fix/audit-fixes`; see item 11).

## Where things stand (2026-12-09)

**Paystack checkout is on `feat/paystack-checkout`.** Its 6 migrations
(`20261209164925` to `20261209184401`) are live as of 2026-12-09.
Read-only checks of policies, grants and columns all match.
`PAYSTACK_SECRET_KEY` and `SUPABASE_SECRET_KEY` are set in Vercel (Preview
and Production). A preview build passed a smoke test, but no paid order has
run against live yet, because live has no brands or products.

**Webhooks.** Paystack's test webhook points at the stable ngrok dev domain:
`https://guppy-pleased-llama.ngrok-free.app/api/paystack/webhook`.
For local testing, run `npm run dev` and
`ngrok http 3000 --url=https://guppy-pleased-llama.ngrok-free.app`. Until
launch, test payments on the deployed site get no webhooks. They're
confirmed by the checkout callback when the customer comes back.

**Before launch:**
- Merge PR #4.
- Put the live `sk_live_` key in Vercel Production as `PAYSTACK_SECRET_KEY`.
- In Paystack's live mode, set the Live webhook URL to
  `https://my-butler-v1.vercel.app/api/paystack/webhook`.
- Leave `PAYSTACK_WEBHOOK_SECRET` unset until the timestamped signature
  has been checked against a real Paystack event on a preview.

**Next session (needs Docker / a local Supabase stack to test migrations):**

- [x] Role migration: store `role_id` in `app_metadata` from
      `handle_new_user()` and backfill existing users (item 1).
      `20261209102634_store_role_in_app_metadata`, live on 2026-12-09. Both
      triggers are verified, and every user has a `role_id`.
- [x] Same migration: save brand contact numbers from signup metadata
      (item 1). Live on 2026-12-09.
- [x] Hide brand payout fields from the public `brands` read (item 1).
      `dcda272`: they move to `brand_payouts`, readable by the owning brand
      and admins only. Live on 2026-12-09.
- [x] Lock down `orders`/`order_items` inserts so clients can't set status
      or prices (item 1). `dcda272`; orders are created by
      `create_checkout_order` (`1744246`). Live on 2026-12-09.
- [ ] Database-backed rate limit for Butler chat; today's limiter lives in
      each server instance's memory (item 11).
- [x] Version the Storage buckets and policies in a migration (item 1).
      `20261210130000_create_storage_buckets_and_owner_policies` (2026-12-10).

**Then:**

- [x] Paystack checkout (item 4). Multi-brand split payments, brand
      payouts, variants, order lines that brands ship, deliver or cancel,
      and admin-approved refunds. Tested end to end in Paystack test mode on
      2026-12-09. Schema live on 2026-12-09, env vars set in Vercel; no live paid order yet.
- [ ] Before launch: custom SMTP in Supabase (the built-in sender only
      delivers to project team members).
- [x] Homepage mock-data fallback removed; sections show launch panels
      until they have real items (item 5, done 2026-12-08).
- [x] Batch loading on `/shop`, `/collections`, `/events`, `/news` and
      `/brands` (item 5, done 2026-12-08).

**Done 2026-12-08 (Drape):** site renamed to Drape (the assistant stays
Butler), logo C (needle and thread) with an outlined "Drape" wordmark and new
icons, every gradient replaced with flat colour, all lint errors and warnings
fixed, and migration `20261208201434_catalog_created_at_and_keyset_indexes`
applied to the live project. Design: `plan/2026-12-08-drape-design.md`;
plan: `plan/2026-12-08-drape-plan.md`.

**Done 2026-12-09:** all Supabase advisor warnings resolved
(`20261208203807_resolve_database_advisors`, applied with `supabase db push`)
except two dashboard-only items: leaked-password protection (Pro plan) and the
Postgres security upgrade. African fashion photography across the homepage,
catalog pages and auth pages (`public/Photos/`, credits in `CREDITS.md`), and
the auth pages rebuilt as full-screen photo splits.

---

## 1. Security: RLS + role assignment lockdown

**Why first:** every read in `lib/fetches.ts` runs through the browser
Supabase client. The only thing standing between one user's data and another's
is Row Level Security. This has to be right before anyone real signs up.

**Confirmed finding (static code review, no DB access):**
`app/auth/signup/signup-form.tsx` sets `role_id` (2 = customer, 4 = brand)
directly inside the client-side `supabase.auth.signUp({ options: { data: {...} } })`
call. `user_metadata` set this way is attacker-controlled — anyone can call the
Supabase Auth REST API directly (bypassing the form entirely) and set
`role_id` to anything. There is no server-side trigger, auth hook, or edge
function in this repo enforcing/validating it. No `supabase/migrations`
directory exists in the repo at all, so schema and RLS policies aren't
version-controlled locally — meaning there is currently no way to review or
diff policy changes in code review.

**Tasks:**
- [x] Centralize role constants (`lib/roles.ts`, `ROLE_CUSTOMER` / `ROLE_BRAND`)
      and replace the bare `2` / `4` literals in `signup-form.tsx`,
      `login-form.tsx`, `proxy.ts`, `UserProvider.tsx`, `use-user-info.tsx` —
      pure hygiene, does not change behavior or close the actual hole below.
- [x] **Verified and fixed live, via Supabase MCP against project
      `lizntcmxpepbnqbmmfvk`.** RLS was enabled on every table, but the
      Postgres advisor + a direct `pg_policies` query showed it was
      substantially non-functional:
      - Every table's INSERT policy had `WITH CHECK (true)` — no ownership
        enforcement at all. Fixed: `bookmarks`/`camera_pictures`/`cart`/
        `chats`/`reviews` → `auth.uid() = user_id`; `brands`/`customers` →
        `auth.uid() = id`; `collections`/`events`/`news`/`products` →
        `auth.uid() = brand_id`. `categories` and `notifications` had their
        INSERT policy dropped with no replacement (no legitimate client-side
        insert path — categories is admin-managed, notifications are
        created by the `customers_insert_notify` trigger, which is
        `SECURITY DEFINER` and bypasses RLS regardless).
      - `cart`, `chats`, `customers`, `notifications` had SELECT policies
        with a bare `true` qualifier — any authenticated user (and, for
        `notifications`, any signed-out visitor, since its policy's role was
        `public`) could read every other user's cart, AI chat history,
        customer profile, or notifications. Rescoped all four to
        `auth.uid() = user_id` / `= id`. `chats` also had an unrestricted
        UPDATE policy (`USING (true)`); rescoped the same way.
      - `products`/`collections`/`events`/`news` had **no UPDATE or DELETE
        policy at all** — RLS defaults to deny with no matching policy, so
        not even the owning brand could save an edit or delete their own
        listing. This is exactly what the brand-dashboard edit pages built
        in the previous pass need; added owner-scoped UPDATE/DELETE
        (`auth.uid() = brand_id`) to all four.
      - Pinned `search_path = ''` on all six `SECURITY DEFINER` functions
        (`function_search_path_mutable` advisor warning).
      - Re-ran `get_advisors` after: all `rls_policy_always_true` (13) and
        `function_search_path_mutable` (6) warnings are gone. What remains
        is expected noise (GraphQL schema-visibility warnings for tables
        that are legitimately public or now correctly RLS-scoped) plus two
        items below that aren't SQL-fixable.
- [x] **Fixed the actual role/ownership hole in the RPCs**, not just the
      table policies: `update_customer_details` and `update_brand_details`
      took `_supabase_user_id` as a caller-supplied argument and updated
      that row with **zero check that the caller was that user** — and both
      were callable by the `anon` role, so this was an unauthenticated way
      to overwrite any customer's or brand's profile. Added
      `IF auth.uid() != _supabase_user_id THEN RAISE EXCEPTION` to both.
- [x] **Two more concrete bugs found and fixed while in here, unrelated to
      the security review but blocking real functionality:**
      - `handle_new_user()` (the `AFTER INSERT ON auth.users` trigger that
        creates the `customers`/`brands` row on signup) inserted into
        `brands.contact_no`, a column that doesn't exist — the column is
        `contact`. This threw on every brand signup, which the trigger's own
        exception handler re-raised, rolling back the whole signup
        transaction. **Brand signup was completely broken in production**
        until this was fixed.
      - `toggle_bookmark()` operated on the `cart` table instead of
        `bookmarks`, and referenced `target_id`/`target_type` columns that
        only exist on `bookmarks` — every bookmark attempt threw `column
        target_id does not exist`. Bookmarking did not work at all. Fixed to
        target `bookmarks`.
- [x] Pulled the DB schema + policy history into `supabase/migrations/`: a
      best-effort baseline reconstruction of the full schema as it stood
      before this session's fixes, plus the six fix migrations reproduced
      verbatim with their real Supabase-assigned versions/names. Not a
      perfect `pg_dump` (indexes beyond PK/UNIQUE weren't captured, and one
      trigger's table attachment is inferred, not re-verified — both noted
      in the file's header comment) but the schema and its history are now
      reviewable by reading the repo instead of only by querying the live
      project.
- [!] **Not SQL-fixable, needs manual action in the Supabase dashboard:**
      Postgres 15.8.1.121 has outstanding security patches
      (Database → Settings → Infrastructure → upgrade); leaked-password
      protection (HaveIBeenPwned check) is disabled (Authentication →
      Policies → Password settings).

**Found in the 2026-12-08 audit (open unless marked):**

- [ ] **Roles still come from client-writable `user_metadata`.** RLS
      protects the data, but routing and UI follow whatever `role_id` a user
      sets on themselves, and Google sign-ups carry no `role_id` at all. App
      code now resolves roles through `getUserRole()` (`lib/roles.ts`),
      which reads `app_metadata.role_id` first and defaults to customer.
      Remaining: have `handle_new_user()` write the role to
      `raw_app_meta_data` and backfill existing users. Test signups locally
      first: a broken trigger blocks every signup.
- [~] **Brand contact numbers were never saved.** auth-js ignores `phone`
      when `signUp` also has an email, so `handle_new_user()` (which reads
      `NEW.phone`) stored every brand's `contact` as null. The form now sends
      `brand_contact` in metadata; the trigger still needs
      `COALESCE(NEW.phone, NEW.raw_user_meta_data->>'brand_contact')`. Do it
      in the same migration as the role change.
- [x] **`brands` exposes payout details publicly.** Fixed in `dcda272`
      (live on 2026-12-09). RLS is row-level, so
      approved brands' `payout_account_number`, `payout_bank_code`,
      `paystack_subaccount_code` and `commission_rate` are readable by
      anyone, and `getBrands()`/`getBrand()` select `*`. Move payout fields
      to an owner/admin-only table before brands fill them in.
- [x] **Customers can create "paid" orders.** Fixed in `dcda272` and
      `1744246` (live on 2026-12-09). The `orders` INSERT policy
      only checks `customer_id`, so clients can set `status` and
      `total_amount`; `order_items` accepts any price/status and allows
      inserts into non-pending orders. Create orders server-side (service
      role or a `SECURITY DEFINER` RPC that prices from `products`).
- [ ] **Storage isn't in the repo.** No migration or `config.toml` entry
      creates the buckets (`products`, `collections`, `events`, `news`,
      `avatars`, `camera-pictures`) or their policies, so a fresh
      `supabase start` has none and every upload fails locally.
      Done on 2026-12-10 for the local-only `Local development` bucket, which
      holds seed.sql's images. It's declared in `config.toml` with files in
      `supabase/storage/local-development`, so `supabase db reset` restores
      it. The upload buckets above are still open.

All migrations were applied via `mcp__Supabase__apply_migration` against
project `lizntcmxpepbnqbmmfvk` (My-Butler) and verified afterward with
`get_advisors` and a direct `pg_policies` query — not just applied blind.

---

## 2. Brand onboarding model

**Why second:** this is a product decision, not just an implementation detail
— it determines whether an admin role/approval queue needs to exist before
launch, and it changes the signup flow and data model (a `status` field on
`brands`, most likely).

**Current state:** fully open self-serve. `role_id = 4` at signup grants
immediate, live access to `/brand-dashboard` — no review step, no admin
concept anywhere in the codebase (`role_id` only has 2 and 4 defined).

**Decision: hybrid.** Brands keep immediate self-serve dashboard access;
their public-facing listings stay hidden until an admin approves them.

**Tasks:**
- [x] `brands.status` (`pending`/`approved`/`rejected`, default `pending`).
- [x] Admin status via a dedicated `admins` table with **no INSERT policy
      for any client role** — deliberately not a self-assignable `role_id`,
      since that would reopen the exact class of hole just closed on
      `role_id` 2/4 (client-writable `user_metadata` at signup). Admin
      status can only be granted with direct database access. A short SQL
      snippet to seed the first admin is in the summary below — the
      `admins` table is currently empty.
- [x] `update_brand_status(_brand_id, _status)` RPC checks the caller
      against `admins` before changing anything, and notifies the brand of
      the decision via the existing `notifications` table.
- [x] Public SELECT on `brands`/`products`/`collections`/`events`/`news`
      rewritten to `status = 'approved' OR auth.uid() = brand_id` — a
      pending brand still sees and can manage its own catalog; nobody else
      sees it until approved.
- [x] `/admin` — lists pending brands with approve/reject, gated both
      client-side (checks `admins` membership, shows "Not authorized"
      otherwise) and in `proxy.ts` middleware (queries `admins` directly
      server-side, not a JWT claim).
- [x] Pending/rejected banner in the brand-dashboard layout — explains that
      the brand can keep building but customers won't see it yet.
- [x] **Migration applied live** (`add_brand_status_and_admin_review`,
      version `20260729191345`) after the Supabase MCP approval gate that
      blocked it earlier finally cleared. Verified afterward with
      `get_advisors` (no new warnings beyond expected GraphQL-visibility
      noise) and a direct `pg_policies` read confirming every policy matches
      intent exactly. This feature is fully live end to end.
- [x] **Polish, done.** Admin sidebar link: `AppSidebar` now checks
      `getIsAdmin` for the signed-in user and, if they're in the `admins`
      table, shows an "Admin" group with a link to `/admin` — regardless of
      whether that account is otherwise using the customer or brand
      context, since admin status is independent of `role_id`.
- [x] **Polish, done.** "Application submitted" step: `/auth/verify-email`
      (shown right after signup, before email confirmation) now branches on
      `role_id` — brands see "Application submitted" copy explaining the
      verify-then-review flow instead of the generic customer "check your
      email" message. Also fixed a real bug found while doing this: the
      brand signup's `emailRedirectTo` pointed at `/brand`, a route that
      doesn't exist (404) — corrected to `/brand-dashboard`, which already
      has the pending/rejected status banner for exactly this moment.
- [x] **The `admins` table was empty — now seeded.** Done earlier this
      session (see the AI tool-calling / admin verification summary): the
      current user was inserted into `admins` directly and `/admin` access
      was confirmed to work end to end.
- [x] **Signup and email confirmation reworked (2026-12-08).** Confirmation
      links now go to `app/auth/confirm/route.ts`, which creates the session
      on the server and sends brands to `/brand-dashboard` and customers to
      `/auth/email-verified`. Before, the proxy saw no session yet and
      bounced brands to the login page. The verify page gets the account
      type from `?account=brand` (there's no session before confirmation),
      and has an expired-link state with a resend form. Links opened in
      another browser land on login with a "your email is confirmed" note.
- [ ] **Optional:** change the "Confirm signup" email template to
      `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email` so
      confirmation also signs people in on a different device. The route
      already supports it.

---

## 3. Cache invalidation strategy for catalog data

**Why:** `ReactQueryClientProvider` sets `staleTime: Infinity` /
`gcTime: Infinity` globally. Only the `notifications` table has a realtime
subscription (`hooks/use-user-info.tsx`). Nothing refreshes `products`,
`collections`, `events`, or `news` after first load — a brand adding a
product won't be visible to already-loaded customer sessions.

**Tasks:**
- [x] Global `staleTime` changed from `Infinity` to 2 minutes (`gcTime` from
      `Infinity` to 10 minutes) in `ReactQueryClientProvider`.
- [x] Extended the realtime-invalidation pattern already used for
      `notifications` to `products`, `collections`, `events`, `news`, and
      `brands` — new `useCatalogRealtime()` in `hooks/use-user-info.tsx`,
      subscribed unconditionally (not gated on login, since catalog browsing
      is public). Uses a new shared `invalidateTable()` helper
      (`lib/utils.ts`) instead of duplicating the predicate per table.
- [x] Added direct `invalidateTable()` calls after the four brand-dashboard
      "create" mutations (products/collections/events/articles `new` pages)
      as a fallback — **realtime `postgres_changes` only fires if a table is
      added to Supabase's `supabase_realtime` publication, which I couldn't
      verify without DB access, so don't rely on the realtime piece alone.**
- [x] Update/delete mutations: covered since the edit pages were rebuilt
      (item 7). The shared forms and delete handlers call `invalidateTable()`.
- [x] **Catalog realtime replaced (2026-12-08).** Confirmed the fear above:
      `products`/`collections`/`events`/`news` were never in the
      `supabase_realtime` publication, so `useCatalogRealtime()` never fired
      for them. Rather than publish them (every change, including the rating
      update after each review, would make every open browser refetch the
      whole catalog), the listener was removed. Catalog queries now refetch
      on window focus once older than `staleTime` (`isCatalogQuery` in
      `ReactQueryClientProvider`).
- [x] **Notifications realtime fixed (2026-12-08).** The subscription was
      keyed on the user object, which auth-js replaces on every tab focus and
      token refresh. Re-subscribing under the same channel name reused the
      channel that was still closing, so live notifications silently stopped
      after the first tab switch. It's now keyed on the user id, uses a unique
      channel name per subscription, and filters to the user's own rows.

---

## 4. Checkout / payments

> **Status 2026-12-08: the Stripe flow described below no longer exists.**
> Payments moved to Paystack (migration
> `20260819172000_replace_stripe_connect_with_paystack_and_add_variants`,
> which added `brands.paystack_subaccount_code`/payout fields,
> `orders.paystack_reference`, `product_variants` and `payment_splits`), and
> every Stripe route (`app/api/checkout`, `app/api/stripe/*`) was deleted in
> commit `5985407`. Nothing replaced them, so the cart's Checkout button
> called a missing route; it now shows a disabled "Checkout coming soon"
> state. The Stripe notes are kept below as history and as a reference for
> the Paystack build.
>
> **Paystack checkout, to do:**
>
> - [x] Server route that prices the cart from `products` (never the
>       client), creates the order and items (needs the orders lockdown in
>       item 1), and initializes a Paystack transaction split across brand
>       subaccounts. `1744246` (`create_checkout_order`), `0c869c5`
>       (`/api/checkout` and its callback).
> - [x] Webhook that verifies Paystack's signature, marks the order paid,
>       records `payment_splits`, clears the cart and notifies the customer.
>       `2a3e64d` (`confirm_order_payment`), `8d56a11` (webhook), `0f74eb5`
>       (refund events match on `data.reference`).
> - [x] Brand subaccount onboarding in the brand settings "Payments" section
>       (currently an empty heading). `7b0f81b`.
> - [x] Env vars: Paystack secret key and `SUPABASE_SERVICE_ROLE_KEY`
>       (neither is in `.env.local`). `92cc7f0`: `PAYSTACK_SECRET_KEY` and
>       `SUPABASE_SECRET_KEY` (the new `sb_secret_` key, which replaces the
>       service role key). `PAYSTACK_WEBHOOK_SECRET` is optional; when set,
>       the timestamped `Paystack-Signature` header is required. Set in Vercel
>       (Preview and Production).
> - [x] Wire `toggle_cart` and the cart to `product_variants`
>       (`cart.variant_id` exists, but nothing uses it yet). `27be1c3`,
>       `db9f078`.
>
> **Paystack findings (2026-12-09).** Details are in the design doc,
> facts 1 to 13.
>
> - **Refunds:** a partial refund on a split payment is taken in full
>   from Drape's balance, and the brand's subaccount isn't touched.
>   `refunds.brand_share_amount` is what to recover from the brand. Check
>   the first live refund's settlement, because test mode credits the whole
>   payment to Drape's balance.
> - **Fees:** Paystack's fee (1.5%, plus ₦100 from ₦2,500, capped at
>   ₦2,000) comes out of Drape's commission. Paystack refuses a split that
>   leaves Drape less than the fee, so checkout refuses such orders with
>   "This order is too small to pay for online" (`ORDER_TOO_SMALL`).
> - **`percentage_charge`** on subaccounts is ignored with a dynamic split.
> - **Test-mode account lookups** are limited to 3 a day against real
>   banks.

**Why:** `cart` and `toggle_cart` exist, but no payment integration or
checkout flow was found anywhere in `app/`. Without this, brands have no way
to actually sell and customers have no way to actually buy — this is the gap
between "demo" and "marketplace."

**Decision: Stripe, full flow** — cart review through order records, not
just a payment button.

**Finding along the way:** `/cart`'s `CartItemCard` was a complete stub — a
bare `<div>` with a `console.log`, and both call sites (the `/cart` page and
the nav's `CartDrawerTrigger` drawer/dialog) called it with no props at all,
discarding the cart item entirely. This had to be built for real before
"checkout" meant anything.

**Tasks:**
- [x] `CartItemCard` rebuilt — product image/name/price, quantity +/-, and
      remove, wired to real mutations. Both call sites fixed to hydrate cart
      rows against `products` and pass real data.
- [x] `cart` had no UPDATE/DELETE policy (only INSERT/SELECT) — added both,
      owner-scoped, since quantity edits and removal need them.
- [x] `orders` / `order_items` tables. The checkout API route
      (`app/api/checkout/route.ts`) creates a `pending` order under the
      customer's own session — prices and stock come from the DB
      server-side, never trusted from the client — then creates a Stripe
      Checkout Session with the order id in `metadata` and returns the
      redirect URL.
- [x] Stripe webhook (`app/api/stripe/webhook/route.ts`) — verifies the
      signature, flips the order to `paid` on `checkout.session.completed`,
      clears the customer's cart, sends a notification;
      `checkout.session.expired` cancels the pending order. Runs on a new
      service-role Supabase client (`lib/supabase/service.ts`) since a
      webhook has no user session to authenticate as.
- [x] `/orders/[id]` confirmation page; `/brand-dashboard/orders` lists paid
      line items belonging to that brand.
- [x] Full production build (`next build`) verified end to end with dummy
      env vars — every new route compiles and renders.
- [x] **Migration applied live** (`add_orders_and_cart_write_policies`,
      version `20260729191405`) — the Supabase MCP approval gate that
      blocked both this and item 2's migration earlier cleared on retry.
      Verified with `get_advisors` and a direct `pg_policies` read: `cart`
      UPDATE/DELETE and `orders`/`order_items` policies all match intent
      exactly. Checkout, cart quantity editing, and removal are all live end
      to end now, database-side.
- Superseded (Stripe removed): needed `STRIPE_SECRET_KEY`,
  `STRIPE_WEBHOOK_SECRET` and `SUPABASE_SERVICE_ROLE_KEY` before working in a
  real deployment.
- Still relevant for Paystack: refunds/cancellations, shipping address
  collection (`orders.shipping_address` now exists), tax calculation.

**Stripe Connect (brand payouts) — DONE.** Before this, checkout worked but
brands had no way to actually get paid — every dollar landed in the
platform's own Stripe balance with no mechanism to move a brand's share
out. Built on the "separate charges and transfers" pattern rather than
per-brand Checkout Sessions, since the cart/checkout flow already treats a
multi-brand cart as one order:
- [x] Migration `add_stripe_connect_fields`: `brands.stripe_account_id`,
      `stripe_charges_enabled`, `stripe_payouts_enabled` (mirror Stripe's
      own account flags); `order_items.transfer_id`/`transferred_at` (has
      this line item's share of the sale actually been paid out yet).
      Brands have no client-facing UPDATE policy at all (writes go through
      `update_brand_details` or, for these fields, a server route using the
      service role client after verifying the caller) — consistent with
      how the table already worked, no RLS changes needed.
- [x] `app/api/stripe/connect/onboard/route.ts` — creates an Express
      connected account for the calling brand (or reuses the existing one)
      and returns a fresh Account Link URL for Stripe-hosted onboarding.
      `app/api/stripe/connect/refresh/route.ts` — where Stripe redirects
      the brand's browser if a link expires; generates a new one and sends
      them straight back in instead of a dead end.
- [x] Webhook gains two responsibilities: `account.updated` syncs
      `stripe_charges_enabled`/`stripe_payouts_enabled` onto the brand's
      row whenever Stripe's own verification status changes (requires the
      Stripe Dashboard webhook endpoint to also be subscribed to Connect
      account events, not just checkout events). On
      `checkout.session.completed`, after marking the order paid, it now
      groups the order's line items by brand, and for every brand that's
      connected and enabled, transfers that brand's total minus the
      platform's cut (`PLATFORM_FEE_PERCENT` in `lib/stripe.ts`, currently
      10%) to their connected account — using `source_transaction` (the
      charge behind the payment) so the transfer draws against funds that
      are actually available. Brands that haven't connected yet are simply
      skipped; their `order_items.transfer_id` stays null so what's owed
      to them is visible (see below) rather than silently lost.
- [x] Brand-dashboard settings page gained a Payments section
      (`stripe-connect-card.tsx`) — connection status plus a "Connect with
      Stripe" / "Continue onboarding" button. The brand-dashboard orders
      list now shows a second "Paid out" / "Payout pending" badge per line
      item, driven by `transfer_id`.
- [x] Verified with `get_advisors` — no new warnings.
- [x] **Follow-up, done: backfill for transfers that were pending when a
      brand wasn't connected yet.** `order_items.transfer_id` stays null
      whenever `transferOrderProceedsToBrands` runs and the selling brand
      isn't connected/enabled at that moment - previously nothing ever
      revisited those rows once the brand did connect. The `account.updated`
      handler now calls `backfillPendingTransfersForBrand` whenever
      `charges_enabled` flips true: it finds every paid order with
      untransferred items for that brand and re-runs
      `transferOrderProceedsToBrands` per order (still against that order's
      own charge as the transfer source). Idempotent by construction — both
      functions only ever touch rows with `transfer_id IS NULL`, so a
      redundant `account.updated` (Stripe can resend it) just finds nothing
      left to do.
- [x] **Follow-up, done: Express dashboard login link.** New
      `app/api/stripe/connect/dashboard-link/route.ts` calls
      `stripe.accounts.createLoginLink` for the calling brand's connected
      account; the settings Payments card now shows a "View Stripe
      Dashboard" button (opens in a new tab) once a brand is fully
      connected, so they can check payout history without ever needing a
      separate stripe.com login.
- Superseded (Stripe removed): the Stripe Dashboard webhook endpoint also
  needed Connect events (`account.updated`) enabled.

---

## 5. Catalog pages: pagination + server rendering

**Why:** `app/page.tsx` is `"use client"` and fetches entire tables with
`select("*")` and no limit for products/collections/events/news/brands. Fine
at seed-data scale; breaks (slow first paint, no SEO, large payloads) once
brand catalogs grow.

**Tasks:**
- [x] Added optional `{ page, pageSize }` params (`PageParams`, backed by a
      shared `paginate()` helper using `.range()`) to `getProducts`,
      `getCollections`, `getEvents`, `getArticles`, `getBrands` in
      `lib/fetches.ts`. Backward compatible — calling with no args still
      fetches the full table exactly as before, so the many existing
      `getX().eq(...)` chained call sites (brand-dashboard list pages, detail
      pages) are untouched.
- [x] Wired the pattern into `/shop` as the reference implementation: a
      `visibleCount` state seeded at `DEFAULT_PAGE_SIZE` (24), a "Load more"
      button that grows it, `hasMoreProducts` heuristic based on whether the
      last page came back full.
- [x] Extended the same pattern to `/collections`, `/events`, `/news` — same
      `visibleCount` + `pageSize` + "Load more" shape as `/shop`.
      `/collections` has no plain grid section (its listing is carousel-only
      via `CarouselWithSlideTracker`/`NormalCarousel`/`CarouselWithSubCarousel`),
      so its Load more control lives in its own section after the existing
      carousels rather than inside a `.map()` grid like the other three.
- [x] Extended to the homepage (`app/page.tsx`) too, one `visibleCount` per
      resource rather than one shared state, since each feeds a different
      section: `collections` → category-switcher carousel + "Diverse
      Collections" grid (Load more on the grid); `events` → switcher +
      "Anticipated Events" horizontal scroller, which has a fixed-height
      layout, so its Load more sits just below the section instead of
      inside the fixed-height flex column; `news` → switcher + "Top
      Stories" grid (Load more on the grid). `products` only feeds the
      switcher carousel with no dedicated listing section on this page, so
      it's capped at `DEFAULT_PAGE_SIZE` with no Load more control —
      `/shop` already owns the full paginated product experience. `brands`
      stays unpaginated; it's only used for the hero carousel's dot count,
      never rendered as a list.
- [x] **All five catalog-consuming pages now use the pattern** — `/shop`,
      `/collections`, `/events`, `/news`, and the homepage.
- [x] **Regressed (found 2026-12-08), fixed the same day:** the later visual redesign
      (`5985407`, `b52302e`) removed "Load more" from `/shop`,
      `/collections`, `/events` and `/news`, which fetch whole tables again.
      Only the homepage still passes `pageSize`. Now each page feeds its
      editorial sections from a 12-item lead query and ends with a
      cursor-paginated grid (`lib/catalog.ts`, `CatalogGrid`) that auto-loads
      batches 2–3 and then shows a "Show more" button.
- [x] **Homepage shows mock data when a query comes back empty** (fixed
      2026-12-08: `lib/mock-data.ts` deleted; launch panels instead)
      (`lib/mock-data.ts`, fallbacks in `app/page.tsx`). On a fresh launch
      with no approved brands, visitors would see made-up brands and
      products whose links go to items that don't exist. Remove or limit
      the fallback before launch.
- [ ] Server-rendering the initial catalog fetch (currently everything is
      still `"use client"`) is unstarted — larger structural change than fit
      in this pass, and would need to preserve the framer-motion/embla
      carousel interactivity that depends on client state.

---

## Backlog

- **6. AI Butler tool-calling — DONE.** `app/api/chat/route.ts` system
  prompt was a generic `"You are a helpful assistant."` with no access to
  product/brand/event data. Added four AI SDK tools
  (`app/api/chat/tools.ts`: search products/collections/events/brands, each
  a bounded name-filtered query against the live tables — no DB dependency,
  works today), wired into `streamText` with `stopWhen: stepCountIs(5)`, and
  a system prompt that identifies the assistant, instructs it to use the
  tools rather than invent results, and specifies the exact markdown link
  format so recommendations render as clickable links in the existing chat
  UI (which already renders markdown links and silently skips non-text
  message parts — no UI changes needed).
  - [x] **Follow-up, done: rendered result cards instead of plain links.**
        The four search tools now also select each item's image column
        (`product_images`, `display_image`, `profile_picture`). New
        `app/butler/[chat]/tool-result-cards.tsx` renders a horizontally
        scrollable row of compact image cards (photo, name, price/date/
        location) linking straight to the item. `chat-component.tsx` now
        also handles `tool-*` message parts (previously only `text` parts
        were rendered — tool call/result parts were silently dropped) and
        renders the matching card row once a tool call's `state` is
        `output-available`. Updated the system prompt to stop asking the
        model for markdown links on searched items, since the cards are
        now the clickable element and duplicating both looked redundant.

- **7. Brand-dashboard "edit" pages don't edit anything — FIXED.**
  `app/brand-dashboard/{products,collections,events,articles}/[slugAndId]/page.tsx`
  used to render the same read-only detail view as the public storefront
  (products even shipped an "Add to Cart" button inside the brand's own
  dashboard). Rebuilt all four:
  - [x] Extracted each entity's `new/page.tsx` form into a shared
        `<entity>-form.tsx` component taking an optional `initialData` prop,
        used by both the `new` page (create) and the `[slugAndId]` page
        (edit) — `product-form.tsx`, `collection-form.tsx`, `event-form.tsx`,
        `article-form.tsx`.
  - [x] `[slugAndId]` pages now fetch the record, check
        `record.brand_id === brandProfile.id` before rendering (client-side
        guard only — see caveat below), render the form pre-filled, and add
        a "Danger Zone" delete section with an `AlertDialog` confirmation.
  - [x] Fixed `getCategories().eq("brand_id", ...)` in the product/collection
        forms — `categories` has no `brand_id` column at all, so this filter
        was always returning zero rows and the category dropdown was
        permanently empty in both create and (now) edit mode.
  - [x] Added `getProductForEdit` / `getCollectionForEdit` to
        `lib/fetches.ts` — `getProduct`/`getCollection` embed the category
        relation (`category_id (name)`) for display, which isn't the numeric
        value an edit form's `<select>` needs.
  - [x] **Separate bug found and fixed while wiring this up:** every card
        component (`ProductCard`, `CollectionCard`, `EventCard`,
        `ArticleCard`) linked to the wrong place from inside the brand
        dashboard — `ProductCard`/`ArticleCard` pointed at nonexistent
        top-level routes (`/products/...`, `/articles/...`), and
        `CollectionCard`/`EventCard` didn't branch on `/brand-dashboard` at
        all, always linking to the public page. Brands could not have
        reached the new edit pages by clicking their own items without this
        fix.
  - [x] **Caveat resolved.** The client-side `brand_id` check on each edit
        page was never the real security boundary — and until the item 1
        fix, it was the *only* thing stopping a crafted direct API call,
        because `products`/`collections`/`events`/`news` had no RLS
        UPDATE/DELETE policy at all. Both problems are fixed now: the DB
        enforces `auth.uid() = brand_id` on UPDATE/DELETE independently of
        the client check, and (separately) RLS previously blocked these
        tables' UPDATE/DELETE entirely, which means the Save/Delete buttons
        built in this pass would have silently no-opped against the live
        database until the item 1 migrations were applied.
  - [x] **Storage cleanup on delete — DONE.** Added
        `getStoragePathFromPublicUrl(url, bucket)` to `lib/utils.ts`
        (strips a public Storage URL down to the object path Storage's
        `.remove()` expects). All four `handleDelete` handlers now delete
        the DB row first (must succeed), then best-effort remove the
        associated file(s) from Storage — products loop over
        `product_images`, the other three remove a single `display_image`.
        Storage failures are logged, not surfaced as a user-facing error,
        since the DB delete already succeeded and is the part that matters.

- **8. Homepage content refurbish — DONE.** Two sections weren't placeholder
  text so much as actually broken/unrelated content:
  - [x] The hero carousel had zero slides — an empty `<CarouselContent>`
        with dot indicators sized to `brands.length` pointing at nothing.
        Replaced with a real brand-spotlight carousel using the `brands`
        data already fetched on the page (image, name, description, link to
        `/brands/{id}`), with a logo/tagline fallback slide for when there
        are no brands yet.
  - [x] "Transform Your Business at Texcellence 2025" was wholesale
        unrelated conference-landing-page content — Keynotes/Panel
        Sessions/Networking/Live Demos, generic B2B copy, the same
        `ButlerAIDark` image repeated 8 times, and four "View the Agenda"
        buttons linking to `/agenda`, a route confirmed not to exist
        anywhere in the app (dead link). Replaced with "How Butler A.I
        works for you" using the identical grid structure (content-only
        swap, responsive layout untouched) showing the app's real four
        pillars — Butler A.I, Shop, Collections, Events — each linking to
        its real route, using the theme-aware images already imported for
        the tile grid above rather than new assets.

- **9. Server-rendering the catalog pages — deliberately deferred.**
  Explicitly the item flagged as riskiest to do well: `/shop`, `/collections`,
  `/events`, `/news`, and the homepage are all `"use client"` and built
  around `useTheme`, `useIsMobile`, embla carousel refs, and framer-motion
  state that assume a client render. Converting the initial data fetch to
  the server while preserving that interactivity is a real architectural
  change, not a content or query tweak, and doing it carelessly on top of
  everything else in this pass risked breaking the app's most-visited pages
  with no way to catch it before a real browser test. Not attempted this
  session — worth its own focused pass with browser verification, not a
  tack-on to a session already touching this much surface area.

- **10. Reviews — DONE.** `reviews` had no `product_id` column at all —
  just `user_id`/`rating`/`review_text`/`created_at` — so the product page's
  "Customer Reviews" tab had nothing to query against and was hard-commented
  out with a static "No reviews yet" placeholder.
  - [x] Migration `add_review_product_reference_and_rating_sync`: added
        `product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE`,
        a `UNIQUE (product_id, user_id)` constraint (one review per customer
        per product — resubmitting is an update, not a second row), UPDATE/
        DELETE RLS policies scoped to `auth.uid() = user_id` (INSERT/SELECT
        already existed), and a `SECURITY DEFINER` trigger
        (`update_product_rating_stats` / `reviews_update_product_rating`)
        that recomputes `products.rating`/`reviews_count` on every
        insert/update/delete so those denormalized display fields stay
        accurate automatically.
  - [x] Migration `add_review_reviewer_name_snapshot`: added
        `reviewer_name text NOT NULL`. A live join from `reviews` to
        `customers` for the reviewer's display name would silently return
        null for every review except the viewer's own, because `customers`
        SELECT is correctly locked to `auth.uid() = id` — the same reason
        `order_items` snapshots `product_name`/`unit_price` instead of
        joining. `reviewer_name` is captured from the customer's
        `display_name` at submission time instead.
  - [x] `lib/fetches.ts`: `getProductReviews(productId)` (public, all
        reviews for a product) and `getMyReviewForProduct(productId, userId)`
        (the logged-in customer's own review, if any).
  - [x] `lib/mutations.ts`: `submitReview()` — upserts on the
        `(product_id, user_id)` conflict, so a second submission edits the
        existing row instead of violating the unique constraint.
  - [x] `app/shop/[slugAndId]/product-reviews.tsx` (new): renders the
        review list (star rating, `reviewer_name`, date, text) and, for
        logged-in customers, a star-picker + textarea submission form that
        shows their existing review with an "Edit" action instead of a
        second form once they've already reviewed. Wired into
        `app/shop/[slugAndId]/page.tsx`'s Reviews tab, replacing the
        commented-out block.

- **11. Full-project audit — 2026-12-08.** Reviewed auth, uploads,
  realtime, caching, the AI chat, and RLS. Everything that didn't need a
  migration is fixed in `b18d74c`; open findings are listed under items 1,
  4 and 5 and at the top of this doc.
  - [x] Profile saves no longer wipe the avatar/logo (the picture state
        started as `""` and was always sent).
  - [x] Google sign-ins work as customers (no `role_id` in their metadata
        used to make every role check fail).
  - [x] Uploads use generated object names (`buildStorageObjectName`):
        same-name files (e.g. iPhone `image.jpg`) used to overwrite other
        items' images, and non-ASCII names were rejected by Storage.
        Avatars get a new name per upload, and the old file is deleted only
        after the profile saves.
  - [x] Slugs include the row id (`generateItemSlug`), since `slug` is
        UNIQUE across all brands on products/events/news and a second
        "White T-Shirt" failed to save.
  - [x] Loading vs empty states fixed on list pages (`ListPlaceholder`);
        detail and edit pages show `ItemUnavailable` instead of spinning
        forever on a failed query; not-found queries aren't retried.
  - [x] Signed-in users no longer see login prompts flash while their
        profile loads (`useProfileStatus` + `ProfileStatusFallback`), and the
        app no longer remounts when the session resolves.
  - [x] Butler chat requires sign-in, has per-account rate limits, caps
        message length, history and output, validates messages
        server-side, and saves chats reliably.
  - [x] Settings separate the read-only login email from the editable
        contact email.
  - [x] Smaller: camera cleanup used the wrong bucket; the dropzone's
        "too many files" error never cleared; the password-reset link had a
        double slash.
  - [x] Cleanup (`25005bb`): removed `static-data/` (sidebar links now live
        in `AppSidebar.tsx`) and the specs/plans for merged features under
        `docs/`.
