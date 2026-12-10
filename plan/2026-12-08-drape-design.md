# Drape: rename, logo, catalog loading, homepage launch states and no gradients

Date: 2026-12-08 · Status: approved by the user on 2026-12-08

## Why

- "My Butler" reads wrong as the name of the whole site. The site becomes
  **Drape**; the AI assistant keeps the name **Butler**.
- The redesign removed pagination from the catalog pages: each one loads the
  whole table in one request. That's fine with no data and breaks at a few
  hundred rows.
- The homepage falls back to `lib/mock-data.ts` when a query comes back empty.
  The live database has 0 rows in products, collections, events, news and
  brands, so every visitor today sees made-up items whose links lead to
  "item unavailable". The homepage has to look intentional with no data, and
  never show something that isn't real.
- The user doesn't want gradients anywhere in the product. About 20 files use
  them today, mostly as dark fades over photos so text stays readable.

## Goals, non-goals, anti-goals

Goals

- Every visible mention of the site name says Drape, and the new logo (mark +
  wordmark) replaces the text wordmark, the PNG logo and the "B + bow tie"
  mark.
- Catalog pages load in batches and stay fast and correct as brands add items.
- The homepage keeps its layout, photography and polish with zero catalog data,
  and switches to real content per section as it arrives.
- No gradients left in the app's UI code.

Non-goals

- Renaming infrastructure: the Supabase project, `supabase/config.toml`
  `project_id` (renaming it orphans the local Docker volumes), the repo folder,
  the git remote, the Vercel project or domain.
- Changing site typography beyond the logo wordmark. (Body text is forced to
  Arial in `globals.css` even though Geist is loaded; worth revisiting
  separately.)
- Search, filters or sorting on catalog pages (none exist today).
- Server-rendering the first batch of each catalog page (an SEO follow-up).

Anti-goals

- Any fake product, brand, event or story on any page.
- Any link that leads nowhere real.
- Any gradient, in new or existing UI.
- Changing the site's colours: the blue accent stays.
- A single icon on a coloured shape as the logo (the current
  `components/Custom-UI/logo.tsx` is exactly that and goes).

## Approaches considered

Catalog loading

1. **Numbered pages** (`?page=3`). Good for search results and shareable
   positions; clunky for browsing on a phone, and offset pages skip or repeat
   items when brands add products mid-browse.
2. **Pure infinite scroll.** Natural on mobile, but the editorial sections and
   anything below the grid become unreachable, memory grows without limit and
   Back loses your place without extra work.
3. **Hybrid (picked):** a lead query feeds the editorial sections; one endless
   grid sits last on the page, auto-loads a few batches as you near the end,
   then hands over to a "Load more" button. Cursor-based fetching so new items
   never shift what's next. Picked by the user on 2026-12-08.

Homepage with no data

1. **Hide empty sections.** Honest, but at launch that leaves a thin page.
2. **Seed real launch content.** Depends on real brands signing up first.
3. **Launch states per section (picked):** same layout and photography, each
   section shows an honest "launch" version until it has enough real items,
   with calls to action that go somewhere real. Picked by the user on
   2026-12-08.

Logo: directions A (fabric draped over a rail), B (stitched panels) and
C (needle and thread) were mocked; the user picked **C**.

## Part 1: rename and logo

Logo C, as approved: a needle forms the stem of the D; the thread from its
eye curves round to form the bowl. Lowercase "drape" wordmark in Fraunces 600.
Source geometry is in the brainstorm mockup (`mark-c`, 120×120 viewBox).

**Palette: keep the blue (decided by the user).** The needle is near-black
in light mode and white in dark mode; the thread uses the existing
`brandLight` #008cba / `brandDark` #65d1fd. No other site colours change. An
indigo-and-terracotta option was shown and not picked.

- Three components hard-code `#65d1fd` for the active carousel dot
  (`HeroSection`, `SlideTracker`, `CarouselWithSlideTracker`); they switch to
  the theme tokens so the dot is correct in light mode too.

Build

- `components/Custom-UI/Brand/DrapeMark.tsx`: the mark as inline SVG, coloured
  through CSS variables/`currentColor` so light/dark follow the theme.
- `components/Custom-UI/Brand/DrapeLogo.tsx`: mark + wordmark lockup, with a
  size prop. The wordmark is outlined to SVG paths once (from the Fraunces
  font file) so no web font loads just for the logo. *(My call.)*
- Replace the NavBar "My Butler" text, the AppSidebar PNG (delete
  `public/Logo/`), the Footer wordmark, and the `Logo` component used by
  `HeroSection` and `PagesBentoSection` (delete `components/Custom-UI/logo.tsx`).
- Icons: `app/icon.svg` (the mark, with a `prefers-color-scheme` style block
  so the needle reads on light and dark browser tabs), `app/apple-icon.png`
  (180px, rendered from the SVG); delete `public/favicon.ico`.
  Follow the metadata file conventions in `node_modules/next/dist/docs/`.
- Copy: root metadata title `Drape` with template `%s | Drape` and a real
  description; brand dashboard title; login ("Log in to your Drape account"),
  signup, verify-email ("sell on Drape"), the camera share text, the chat
  system prompt ("Butler, the AI shopping assistant for Drape"), Footer
  copyright and tagline, README, `package.json` name `drape`.
- Kept: the `/butler` route, "Ask Butler", "Butler A.I" nav items, and
  Butler-named code identifiers.

## Part 2: catalog loading

Pages: `/shop`, `/collections`, `/events`, `/news`, `/brands`.

Today each page runs one unpaginated query and feeds it to several sections;
`/shop` shows the same products in three separate grids.

Design

- **Lead query:** the newest 12 items feed the editorial sections at the top
  (featured item, carousel, highlight blocks). Plain `useQuery` as now, with a
  limit.
- **Endless grid:** one grid, last on the page ("All products", "All
  collections", …), backed by TanStack `useInfiniteQuery`
  (`@supabase-cache-helpers/postgrest-react-query` 1.13.9 has no infinite
  hook). The query key includes the table name so the existing
  catalog refetch-on-focus rule still applies.
- **Duplicate grids go:** mid-page grids that repeat the same items are removed;
  editorial sections stay. The plan lists exactly which section goes on each
  page so the user can check it.
- **Cursor fetching:** order by `created_at desc, id desc` (events:
  `start_date asc, id asc`, matching today); each batch asks for the 24 items
  after the last one loaded. 24 fits every grid's column count (1/2/3/4).
- **Auto, then button:** a sentinel near the end of the grid auto-loads
  batches 2 and 3 (up to 72 items); after that a "Show more" button. The button
  disappears when there's nothing left.
- **Errors:** a failed batch shows an inline "Couldn't load more. Try again"
  button; loaded items stay.
- **Back button:** loaded batches stay cached (`gcTime` 10 min), so going back
  restores the items and Next.js restores the scroll position.
- **Indexes:** composite indexes matching each sort order, in a migration
  applied alongside the pending role migration. Tables are empty, so nothing
  is slow before then.

## Part 3: homepage launch states

- Remove the mock fallback and delete `lib/mock-data.ts` (only `app/page.tsx`
  imports it).
- Each data section has a minimum (my call); below it, the section shows its
  launch version instead of mixing real and placeholder cards:

| Section | Data | Min | Launch version |
| --- | --- | --- | --- |
| Hero | collections | 1 | Full-bleed brand-story slide from the existing photography; "Start selling on Drape" and "Ask Butler" |
| New Arrivals. | products | 4 | Photo panel: first drops are on the way; "Start selling on Drape" |
| Diverse Collections. | collections | 3 | Photo panel inviting brands to publish a first collection |
| Brands Worth Discovering. | brands | 2 | "Be one of the first brands on Drape"; apply to sell |
| Anticipated Events. | events | 1 | Invitation to list a show, pop-up or launch |
| Top Stories. | news | 1 | Brand stories and launch notes will appear here; links to /shop |

- `ShopByCategory` and `PagesBentoSection` keep their content; only the logo
  swap and the gradient removal (Part 4) touch them.
- One shared `LaunchPanel` component (photo, headline, short copy, one or two
  calls to action) keeps the sections consistent; each passes its own photo
  and copy. Text sits on a solid panel beside or over a solid scrim, no
  gradients, sentence case, no all-caps labels. Section headings stay as they
  are.
- Skeletons show while a query loads; the launch version appears only after it
  resolves, so it never flashes. A failed query also shows the launch version
  (the homepage should never look broken; listing pages keep their error
  states).
- "Start selling on Drape" goes to `/auth/signup?account=brand`; the signup
  form reads that parameter to preselect the Brand tab (a small addition).
  Every other call to action goes to an existing route.

## Part 4: remove every gradient

Requested by the user on 2026-12-08. Every `bg-linear-*`, `from-*/via-*/to-*`
and CSS gradient in app UI code goes, replaced with flat colour. Four kinds
exist today:

1. **Dark fades over photos so text stays readable** (`/shop`, `/news`,
   `/collections`, `/events` heroes; the event, collection and news detail
   heroes; `HeroSection`, `ShopByCategory`, `EventCard`, `EventSliderCard`,
   `BrandCard`, and the matching skeletons). Replace with either one flat
   overlay at a single opacity across the photo, or a solid band behind the
   text only, whichever keeps more of the photo visible in that component.
   White text must keep at least 4.5:1 contrast against the darkest it can sit
   on.
2. **Photos fading into the page background** (seven tiles in
   `PagesBentoSection`). Replace with a hard edge: the photo takes its part of
   the tile and the text sits on the plain page background beside or below it.
3. **Tinted decorative backgrounds** (brand placeholders in `BrandCard` and
   `/brands/[brand]`, the product image backdrop on `/shop/[slugAndId]`, the
   author card and the blue-to-purple author avatar on `/news/[slugAndId]`).
   Replace with flat neutrals that follow light and dark mode; the avatar
   becomes a flat neutral circle with initials.
4. **Skeleton page backgrounds** (`ProductSkeleton`, `EventSkeleton`,
   `CollectionSkeleton`, `ArticleSkeleton`, including indigo and purple tints).
   Replace with the plain page background and flat neutral blocks, so loading
   looks like the page it becomes.

Also remove the colourless `bg-linear-to-br` class in
`app/butler/[chat]/chat-component.tsx` (it does nothing).

Done when a search for `linear-to`, `radial`, `conic`, `-gradient`, `from-`
and `via-` in `app/` and `components/` finds nothing gradient-related.

## Left to the builder

- Exact launch-state copy and which photo goes with which section (from
  `public/Pages/Home`).
- Per-page section mapping for the lead query vs the endless grid, listed in
  the plan.
- The sentinel distance and the loading indicator for each batch.
- For each photo in Part 4, whether a flat overlay or a solid text band works
  better.
