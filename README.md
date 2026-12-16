# Drape

Drape is a fashion discovery and shopping platform for independent Nigerian
brands. It comes with **Butler**, an AI shopping assistant that searches the
live catalog for you.

## What's in it

- **Shop and discover:** products, collections, events and articles from
  approved brands, plus brand pages, bookmarks, a cart, reviews and an events
  calendar.
- **Butler:** an AI chat assistant (Google Gemini through the AI SDK) that
  calls tools to search real products, collections, events and brands, and
  shows the results as cards. Conversations are saved for signed-in users.
- **Camera:** take photos in the browser and save them to your gallery.
- **Brand dashboard:** brands manage their products, collections, events and
  articles, upload images, and see their orders.
- **Brand review:** new brands can build their catalog straight away, but stay
  hidden from customers until an admin approves them.
- **Accounts:** email and Google sign-in, email confirmation, password reset
  and live notifications.

Checkout isn't available yet: payments are moving to Paystack. See
[`plan/work-sequence.md`](plan/work-sequence.md) for what's done and what's
next.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, Turbopack) and React 19, in
  TypeScript
- Tailwind CSS 4, [shadcn/ui](https://ui.shadcn.com) (Radix), Embla Carousel,
  Framer Motion
- [Supabase](https://supabase.com): Postgres with row-level security, Auth,
  Storage and Realtime
- TanStack Query with Supabase Cache Helpers for data fetching and caching
- [AI SDK](https://ai-sdk.dev) 7 with Gemini 2.5 Flash
- React Hook Form and Zod for forms and validation

## Getting started

### Prerequisites

- Node.js 20.9 or later
- A Supabase project, or the [Supabase CLI](https://supabase.com/docs/guides/local-development)
  with Docker for a local one
- A [Google AI Studio](https://aistudio.google.com) API key, for Butler

### 1. Install dependencies

```bash
npm install
```

### 2. Set environment variables

Create a `.env.local` file in the project root:

| Variable | What it's for |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Your Supabase publishable (anon) key |
| `NEXT_PUBLIC_SITE_URL` | The app's URL, used in auth email links (`http://localhost:3000` locally) |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Gemini API key for Butler |
| `NEXT_PUBLIC_LAUNCH_MODE` | `true` while brands are still joining: the homepage and the shop, collections, brands, events and news pages skip catalog fetches and show launch sections. Remove it (or set `false`) once there are enough brands. Restart `next dev` or redeploy after changing it. |

### 3. Set up the database

With a local Supabase stack:

```bash
supabase start
supabase db reset   # applies supabase/migrations and loads supabase/seed.sql
npm run paystack:seed   # gives the seeded brands real Paystack test subaccounts
```

The seed's brands come with placeholder Paystack subaccount codes, which
Paystack doesn't recognise, so checkout fails with "Some subaccount(s) could
not be found" until you run `npm run paystack:seed`. It only runs against a
local Supabase stack with a `sk_test_` Paystack key, uses Paystack's test bank
details, and reuses the subaccounts it made on earlier runs. Run it again
after every `supabase db reset`.

With a hosted project, link it and push the migrations instead:

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

The migrations also create the storage buckets (`avatars`,
`camera-pictures`, `products`, `collections`, `events`, `news`) and their
owner-only upload policies.

Apply every migration before deploying: the catalog pages load in batches
ordered by `created_at`, and the migrations make that column required and
add the indexes the batches use.

A few things aren't in the migrations yet:

- **The first admin.** Admins can't be created from the app. Add one by
  user id:

  ```sql
  insert into public.admins (id) values ('<auth-user-id>');
  ```

- **Auth email.** Before real users sign up, set up custom SMTP in the
  Supabase dashboard: the built-in sender only delivers to your project's
  team members.

### 4. Run it

```bash
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command         | What it does                         |
| --------------- | ------------------------------------ |
| `npm run dev`   | Start the dev server with Turbopack  |
| `npm run build` | Create a production build            |
| `npm run start` | Serve the production build           |
| `npm run lint`  | Run ESLint                           |

## Installing as an app

Drape is a PWA: it can be installed from the browser (Add to Home Screen on
iPhone, Install on Android and desktop). Long-pressing the installed icon offers
shortcuts to Butler, the shop and the cart.

- `app/manifest.ts` is the manifest; the icons are in `public/icons/`.
- `public/sw.js` is the service worker. It never caches pages, because they
  depend on who is signed in. With no connection it shows `/offline`.
- `proxy.ts` lets `/manifest.webmanifest` and `/offline` through for everyone.
  Without that, brand accounts would be redirected to `/brand-dashboard`, which
  breaks installing the app.
- The worker only runs in production builds (`npm run build && npm start`).
  `npm run dev` removes it so it can't serve stale files while you work.

## Project structure

```text
app/                  Routes: storefront pages, /butler, /brand-dashboard,
                      /admin, /auth and the /api/chat endpoint
components/
  Custom-UI/          App components: cards, carousels, sidebars, placeholders
  Shad-UI/            shadcn/ui primitives
  Providers/          Auth, profile, React Query and theme providers
hooks/                Session and profile data, uploads
lib/                  Supabase clients, queries (fetches.ts), mutations,
                      roles, rate limiting and utilities
supabase/             Migrations, seed data and local Supabase config
plan/                 Roadmap and open work (work-sequence.md)
proxy.ts              Session refresh and route protection
```
