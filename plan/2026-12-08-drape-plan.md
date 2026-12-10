# Drape Rename, Catalog Loading, Launch States and No Gradients Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rename the site to Drape with logo C, load catalog pages in cursor-based batches, give the homepage honest launch states instead of mock data, and remove every gradient.

**Architecture:** A small catalog module (`lib/catalog.ts`) owns sort orders, cursor filters and page fetching; a TanStack `useInfiniteQuery` hook and one `CatalogGrid` component sit on top and replace the last grid on each listing page. The homepage decides per section between loading, real content and a launch panel through one pure helper. The logo is hand-made SVG with the wordmark outlined to paths.

**Tech Stack:** Next.js 16.5 (App Router, Turbopack), React 19.3, Supabase (`@supabase/ssr`, PostgREST), TanStack Query 5.101, `@supabase-cache-helpers/postgrest-react-query` 1.13.9, Tailwind CSS 4, shadcn/ui.

**Spec:** `plan/2026-12-08-drape-design.md`

## Global Constraints

- Site name is **Drape**; the AI assistant stays **Butler** (route `/butler`, "Ask Butler", "Butler A.I").
- Do not rename the Supabase project, `supabase/config.toml` `project_id`, the repo folder, the git remote or the Vercel project.
- Colours: keep `brandLight` #008cba and `brandDark` #65d1fd; components use the theme tokens, never new hex values (only `app/icon.svg` and `app/apple-icon.tsx` may contain hex, because they render outside the theme).
- No gradients, no glassmorphism, no all-caps labels; sentence case for new copy; existing section headings stay as written.
- No new runtime dependencies. One-off tooling (opentype.js for outlining the wordmark) runs from the scratchpad and is not added to `package.json`.
- Before writing Next.js-specific code, read the matching page in `node_modules/next/dist/docs/` (icons: `node_modules/next/dist/docs/app/api-reference/file-conventions/metadata/app-icons.md`).
- Do not change the behaviour of the existing `getProducts/getCollections/getEvents/getArticles/getBrands` in `lib/fetches.ts`: the brand dashboard, admin and calendar pages depend on them.
- Deployment order: Task 1's migration must be applied to the live project before Task 6 ships. Without it, products, events and news inserted by the dashboard have `created_at = NULL` and drop out of cursor ordering.
- Batch size 24; lead size 12; batches 2 and 3 auto-load; after that a button.
- Verification baseline: `npx tsc --noEmit` exits 0; `npm run lint` reports only the 6 existing `react-hooks/set-state-in-effect` errors; `npm run build` passes.
- Tests: the project has no test runner. Steps marked **(tests, only if the user says yes)** add Vitest as a dev dependency; skip them otherwise.

## Review Focus

1. Two items with the same sort value land on either side of a batch boundary: neither is skipped nor shown twice (the `id` tie-break). Pinned in Task 4 (optional tests).
2. A batch request fails while the end of the grid is on screen: one inline "Couldn't load more" message, no retry loop, "Try again" fetches that batch. Pinned in Task 5 (behaviour list; checked by reading, as the project has no component tests).
3. The catalog has exactly 24 or 48 items: the final empty fetch ends loading quietly, with no error, no stuck spinner and no button left behind. Pinned in Tasks 4 and 5.
4. A signed-in customer sees a homepage launch panel: brand-signup buttons are hidden for them (the proxy would bounce them off `/auth/signup`), and the panel still reads as complete. Pinned in Task 7.
5. The homepage has 2 or 3 brands, or 1–3 products: the brands section renders without a missing second pair, and New Arrivals shows its launch panel rather than a sparse grid. Pinned in Task 7.

---

### Task 1: created_at defaults and keyset indexes (migration)

**Files:**
- Create: `supabase/migrations/<version>_catalog_created_at_and_keyset_indexes.sql` (version assigned in Step 3)

**Interfaces:**
- Produces: `created_at` is `NOT NULL DEFAULT now()` on products, collections, events, news, brands; indexes `products_created_at_id_idx`, `collections_created_at_id_idx`, `news_created_at_id_idx`, `brands_created_at_id_idx` on `(created_at desc, id desc)` and `events_start_date_id_idx` on `(start_date, id)`.

- [ ] **Step 1: Write the migration SQL**

For each of the five tables: backfill `update ... set created_at = now() where created_at is null`, then `alter column created_at set default now()` and `set not null`. Keep each column's existing type (brands is `timestamp`, the others `timestamptz`). Then `create index if not exists` the five indexes above. Header comment: products, events and news had no default, so dashboard inserts stored NULL.

- [ ] **Step 2: Checkpoint: ask the user before touching the live project**

The live tables are empty, so the change is low-risk, but it is still a schema change on production. Ask in one line; wait for a yes.

- [ ] **Step 3: Apply and sync the file name**

Apply with the Supabase MCP `apply_migration` (name `catalog_created_at_and_keyset_indexes`). Then `list_migrations` and rename the local file to the version it reports, so local and remote history match.

- [ ] **Step 4: Verify on the live project**

Run (read-only): `select table_name, is_nullable, column_default from information_schema.columns where table_schema='public' and column_name='created_at' and table_name in ('products','collections','events','news','brands');`
Expected: `is_nullable = NO` and a `now()` default for all five. And `select indexname from pg_indexes where schemaname='public' and indexname like '%_id_idx';` lists all five indexes. Run the Supabase advisors and confirm nothing new.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/*_catalog_created_at_and_keyset_indexes.sql
git commit -m "Give catalog tables a required created_at and keyset indexes"
```

### Task 2: Drape logo, icons and wordmark

**Files:**
- Create: `components/Custom-UI/Brand/DrapeMark.tsx`, `components/Custom-UI/Brand/DrapeLogo.tsx`, `components/Custom-UI/Brand/wordmark-path.ts`, `app/icon.svg`, `app/apple-icon.tsx`
- Modify: `components/Custom-UI/NavBar.tsx`, `components/Custom-UI/Sidebars/AppSidebar.tsx`, `components/Custom-UI/Footer.tsx`, `components/Custom-UI/Home-Page/PagesBentoSection.tsx`, `components/Custom-UI/Home-Page/HeroSection.tsx`
- Delete: `components/Custom-UI/logo.tsx`, `public/Logo/` (both PNGs), `public/favicon.ico`

**Interfaces:**
- Produces: `DrapeMark({ size?: number = 32, className?: string, title?: string }): JSX.Element` and `DrapeLogo({ size?: number = 28, className?: string }): JSX.Element`, where `size` is the mark's height in px and the wordmark scales with it. Both colour the needle and the wordmark with `currentColor` and the thread with `stroke-brandLight dark:stroke-brandDark`, so they inherit white on the overlay pages.
- Produces: `WORDMARK_PATH: string`, `WORDMARK_VIEWBOX: string` from `wordmark-path.ts`.

- [ ] **Step 1: Outline the wordmark**

In the scratchpad (not the repo): fetch `https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@48,600&text=drape`, download the TrueType `src` it lists, install the latest stable `opentype.js` under the scratchpad, and write the path for `drape` (letter-spacing -0.02em) with its tight bounding box. Save the path and viewBox as the two constants in `wordmark-path.ts`, with a comment naming the font, its axes and the OFL licence.

- [ ] **Step 2: Build `DrapeMark` and `DrapeLogo`**

Geometry from the approved mockup (viewBox cropped to `12 6 110 110`):
```
needle (fill, evenodd): M30 20 C30 13 40 13 40 20 L37.5 100 L35 110 L32.5 100 Z M33.4 20 C33.4 17.5 36.6 17.5 36.6 20 L36.2 31 C36.2 33.4 33.8 33.4 33.8 31 Z
thread (stroke 8, round caps, no fill): M37 25 C53 14 76 16 90 30 C104 46 102 76 86 92 C72 105 52 104 42 96
```
`DrapeMark` is `aria-hidden` unless `title` is given. `DrapeLogo` is a mark and wordmark in a row with a gap of `size * 0.2`, and it carries `role="img"` and `aria-label="Drape"`.

- [ ] **Step 3: Icons**

`app/icon.svg`: the mark with a `<style>` block: needle `#0a0a0a`, thread `#008cba`; inside `@media (prefers-color-scheme: dark)` needle `#ffffff`, thread `#65d1fd`. `app/apple-icon.tsx`: 180×180 `ImageResponse` per `app-icons.md`, the mark centred on a plain `#f5f5f5` square (iOS needs an opaque square; this is the platform tile, not a coloured blob). Delete `public/favicon.ico`.

- [ ] **Step 4: Swap every logo**

- NavBar: the "My Butler" link text becomes `<DrapeLogo size={28} />`, and the link gets `aria-label="Drape home"`.
- AppSidebar: the PNG and the "My Butler" text become `<DrapeLogo size={32} />`.
- Footer: the "My Butler" wordmark becomes `<DrapeLogo size={32} />`.
- PagesBentoSection and HeroSection: `<Logo mode="normal" />` becomes `<DrapeMark size={96} />`.

Then delete `logo.tsx` and `public/Logo/`.

- [ ] **Step 5: Verify**

Run: `npx tsc --noEmit && grep -rn "Custom-UI/logo\"\|/Logo/logo" app components`
Expected: tsc exits 0; grep prints nothing. Then `npm run dev`. The user checks the nav (light, dark, the camera overlay page), the sidebar, the footer and the browser-tab icon in light and dark.

- [ ] **Step 6: Commit**

```bash
git add -A components/Custom-UI app/icon.svg app/apple-icon.tsx public
git commit -m "Add the Drape logo and icons and replace the old marks"
```

### Task 3: Rename copy and carousel dot colour

**Files:**
- Modify: `app/layout.tsx`, `app/brand-dashboard/page.tsx`, `app/auth/login/login-form.tsx`, `app/auth/signup/signup-form.tsx`, `app/auth/(verification)/verify-email/page.tsx`, `components/Custom-UI/Buttons/PictureDialogTrigger.tsx`, `app/api/chat/route.ts`, `components/Custom-UI/Footer.tsx`, `README.md`, `package.json`, `package-lock.json`, `plan/work-sequence.md`, `components/Custom-UI/Home-Page/HeroSection.tsx`, `components/Custom-UI/Carousel/SlideTracker.tsx`, `components/Custom-UI/Carousel/CarouselWithSlideTracker.tsx`

**Interfaces:** none.

- [ ] **Step 1: Replace the copy**

| Where | New text |
| --- | --- |
| `app/layout.tsx` metadata | `title: { default: "Drape", template: "%s \| Drape" }`, `description: "Discover and shop independent Nigerian fashion brands, collections and events, with Butler, your AI shopping assistant."` |
| brand dashboard metadata | `title: "Dashboard"` |
| login heading | `Log in to your Drape account` |
| signup heading | `Create a new Drape account` |
| verify-email | `Thanks for applying to sell on Drape.` (rest of sentence unchanged) |
| camera share text | `Here's an image I captured on Drape.` |
| chat system prompt | `You are Butler, the AI shopping assistant for Drape - a` (rest unchanged) |
| Footer copyright | `© {year} Drape. All rights reserved.` (the Butler tagline stays: it is about the assistant) |
| README title and intro | `# Drape`; the intro names Drape as the site and Butler as its assistant |
| `package.json` / lockfile root `name` | `drape` |
| `plan/work-sequence.md` title | `# Drape — Work Sequence` |

- [ ] **Step 2: Carousel dots use the theme**

In the three carousel files, remove `backgroundColor: "#65d1fd"` from the motion `animate` prop (keep the width animation). Colour the dot with classes instead: the active dot gets `bg-brandLight dark:bg-brandDark`, the others keep `bg-white/40`. This follows the theme without animating a CSS variable.

- [ ] **Step 3: Verify**

Run: `grep -rniI "my butler\|my-butler" --exclude-dir=node_modules --exclude-dir=.next --exclude-dir=.git --exclude-dir=.superpowers . | grep -v "supabase/\|plan/2026-12-08"`
Expected: no output. Then `npx tsc --noEmit` exits 0.

- [ ] **Step 4: Commit**

```bash
git commit -am "Rename the site to Drape and theme the carousel dots"
```

### Task 4: Catalog cursor module and infinite hook

**Files:**
- Create: `lib/catalog.ts`, `hooks/use-catalog-infinite.ts`
- Modify: `components/Providers/ReactQueryClientProvider.tsx` (only if the key check needs it, see Step 3)
- Test (only if the user says yes): `lib/catalog.test.ts`, `vitest.config.ts`

**Interfaces:**
- Produces from `lib/catalog.ts`:
  - `CATALOG_PAGE_SIZE = 24`, `CATALOG_LEAD_SIZE = 12`
  - `type CatalogTable = "products" | "collections" | "events" | "news" | "brands"`
  - `type CatalogRow<T extends CatalogTable> = Tables<T>` (from `types/database.types.ts`)
  - `type CatalogCursor = { sortValue: string; id: string }`
  - `CATALOG_SORT: Record<CatalogTable, { column: "created_at" | "start_date"; ascending: boolean }>`: `start_date` ascending for events (as today), `created_at` descending for the rest
  - `cursorFilter(table: CatalogTable, cursor: CatalogCursor): string`
  - `nextCursor<T extends CatalogTable>(table: T, page: CatalogRow<T>[]): CatalogCursor | undefined`
  - `getCatalogLead<T extends CatalogTable>(table: T, limit = CATALOG_LEAD_SIZE)`: the PostgREST builder (same `select("*")` as the existing fetchers, sorted by `CATALOG_SORT`, then `id`, with `.limit(limit)`), for cache-helpers `useQuery`
  - `fetchCatalogPage<T extends CatalogTable>(table: T, cursor: CatalogCursor | null): Promise<CatalogRow<T>[]>`: throws the `PostgrestError` on failure
- Produces from `hooks/use-catalog-infinite.ts`: `useCatalogInfinite<T extends CatalogTable>(table: T): { items: CatalogRow<T>[]; pagesLoaded: number; isLoading: boolean; isError: boolean; isFetchingNextPage: boolean; isFetchNextPageError: boolean; hasNextPage: boolean; fetchNextPage: () => void }`

- [ ] **Step 1 (tests, only if the user says yes): Write the failing tests**

`npm i -D vitest@latest` (check the latest stable version first), with a `vitest.config.ts` that resolves the `@/` alias and a `"test": "vitest run"` script. Then `lib/catalog.test.ts`:
```ts
test("descending cursor filter quotes the timestamp and tie-breaks on id", () => {
  expect(cursorFilter("products", { sortValue: "2026-12-08T10:00:00.123456+00:00", id: "b" }))
    .toBe('created_at.lt."2026-12-08T10:00:00.123456+00:00",and(created_at.eq."2026-12-08T10:00:00.123456+00:00",id.lt.b)');
});
test("events cursor filter is ascending on start_date", () => {
  expect(cursorFilter("events", { sortValue: "2027-01-01T18:00:00", id: "e" }))
    .toBe('start_date.gt."2027-01-01T18:00:00",and(start_date.eq."2027-01-01T18:00:00",id.gt.e)');
});
test("nextCursor takes the last row of a full page", () => {
  const page = Array.from({ length: 24 }, (_, i) => ({ id: `id${i}`, created_at: `t${i}` }));
  expect(nextCursor("products", page as never)).toEqual({ sortValue: "t23", id: "id23" });
});
test("nextCursor ends on a short or empty page", () => {
  expect(nextCursor("products", [{ id: "a", created_at: "t" }] as never)).toBeUndefined();
  expect(nextCursor("products", [])).toBeUndefined();
});
```
Run `npx vitest run lib/catalog.test.ts`. Expected: FAIL, because `lib/catalog` doesn't exist yet.

- [ ] **Step 2: Implement `lib/catalog.ts`**

Use the browser client the existing fetchers use. The filter strings are fixed by the tests: double-quote the sort value (timestamps contain `:` and `.`, which are reserved in PostgREST `or`), and use `lt`/`gt` by direction with an `id` tie-break. `fetchCatalogPage` orders by the sort column and then `id` in the same direction, applies `.or(cursorFilter(...))` only when `cursor` is set, and ends with `.limit(CATALOG_PAGE_SIZE)`. If the generic `from(table)` doesn't type-check, cast the returned rows to `CatalogRow<T>[]`; no `any`.

- [ ] **Step 3: Implement `useCatalogInfinite`**

Use TanStack `useInfiniteQuery` with `queryKey: ["catalog-infinite", table]`, `initialPageParam: null as CatalogCursor | null` and `getNextPageParam: (last) => nextCursor(table, last)`. Don't set `maxPages`, because dropping earlier pages would make items vanish above the reader. The key contains the table name, so `isCatalogQuery` in `ReactQueryClientProvider.tsx` already matches it; confirm that by reading the function, and change nothing if it does. `items` is `data.pages.flat()`, memoised.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit` (and `npx vitest run` if tests exist).
Expected: exit 0 (and 4 passing tests).

- [ ] **Step 5: Commit**

```bash
git add lib/catalog.ts hooks/use-catalog-infinite.ts   # plus test files if any
git commit -m "Add cursor-based catalog fetching and an infinite query hook"
```

### Task 5: CatalogGrid component

**Files:**
- Create: `components/Custom-UI/Catalog/CatalogGrid.tsx`

**Interfaces:**
- Consumes: `useCatalogInfinite`, `CatalogTable`, `CatalogRow` (Task 4).
- Produces: `CatalogGrid<T extends CatalogTable>(props: { table: T; heading?: string; itemLabel: string; gridClassName: string; renderItem: (item: CatalogRow<T>) => React.ReactNode; skeleton: React.ReactNode; emptyState?: React.ReactNode }): JSX.Element | null`

- [ ] **Step 1: Implement**

Behaviour, in order:
- First load: renders `skeleton`.
- First load failed or returned nothing: renders `emptyState`, or `null` when none is given.
- Items: the `heading` (if given) is a `<p>` styled `text-center text-3xl md:text-4xl`, the style "Style your wardrobe" already uses. Below it is a `div` with `gridClassName`, and each item is wrapped in a `Fragment` keyed by `item.id`.
- Sentinel: an `IntersectionObserver` sentinel after the grid with `rootMargin: "0px 0px 800px 0px"`. It calls `fetchNextPage()` only while `pagesLoaded < 3 && hasNextPage && !isFetchingNextPage && !isFetchNextPageError`. Disconnect it on unmount and whenever those conditions stop holding.
- Show more: once `pagesLoaded >= 3 && hasNextPage && !isFetchingNextPage && !isFetchNextPageError`, an outline `Button` reads `Show more {itemLabel}`.
- Fetching the next batch: a centred `Loader2` spinner with `aria-label="Loading more {itemLabel}"`. The grid gets `aria-busy`.
- A batch fails: shows "Couldn't load more." and a `Try again` button that calls `fetchNextPage()`. The sentinel never retries by itself.
- `!hasNextPage`: no button and no message.

- [ ] **Step 2: Verify**

Run: `npx tsc --noEmit && npx eslint components/Custom-UI/Catalog/CatalogGrid.tsx`
Expected: both clean.

- [ ] **Step 3: Commit**

```bash
git add components/Custom-UI/Catalog/CatalogGrid.tsx
git commit -m "Add CatalogGrid with auto-load, show more and inline retry"
```

### Task 6: Wire the listing pages

**Files:**
- Modify: `app/shop/page.tsx`, `app/collections/page.tsx`, `app/events/page.tsx`, `app/news/page.tsx`, `app/brands/page.tsx`
- Modify: `lib/fetches.ts` (add `getPublicBrandsCount`)

**Interfaces:**
- Consumes: `getCatalogLead`, `CatalogGrid` (Tasks 4–5).
- Produces: `getPublicBrandsCount()`: `supabase.from("brands").select("*", { count: "exact", head: true })`. Exact, because an estimated count ignores RLS and would include pending brands.

- [ ] **Step 1: Swap each page's main query for the lead query**

On every page, replace `useQuery(getX())` with `useQuery(getCatalogLead("<table>"))`. The hero/featured item and the first strip below it read from the lead, as they do now. Every other mid-page item grid goes, and the page's last grid becomes a `CatalogGrid`:

| Page | Keeps (fed by lead) | Removed | Becomes `CatalogGrid` |
| --- | --- | --- | --- |
| /shop | featured + gallery, carousel (`lead[1..11]`), editorial section, "Style your wardrobe" | grid under the carousel, grid before "Style your wardrobe" | last grid, heading "All products", `itemLabel` "products" |
| /collections | featured, grid under it (`lead[1..6]`), editorial section, bento | the second grid (`collections.slice(0, 12)`) | last grid, heading "All collections" |
| /events | featured, carousel (`lead[1..8]`), editorial sections | `rest` grid, first `events` grid | last grid, heading "All events" |
| /news | featured, carousel (`lead[1..]`), "The Fit Files" | "Recommended" grid | the "Latest" grid moves after "The Fit Files" and keeps its heading and `ListPlaceholder` as `emptyState` |
| /brands | hero thumbnails (`lead[0..2]`) and text panel | none | the brand grid, no heading; `ListPlaceholder` as `emptyState` |

Each `CatalogGrid` takes the page's existing grid classes, card component and `LoadingSkeleton`. On /shop, /collections and /events the hero already shows `ListPlaceholder` when empty, so their grids get no `emptyState`. On /brands, `brandCount` comes from `getPublicBrandsCount()` instead of the list length.

- [ ] **Step 2: Verify**

Run: `npx tsc --noEmit && npx eslint app/shop/page.tsx app/collections/page.tsx app/events/page.tsx app/news/page.tsx app/brands/page.tsx`
Expected: clean. Then `npm run dev`. The user checks that each page with no data shows its empty state once (not twice) and that nothing errors in the console.

- [ ] **Step 3: Commit**

```bash
git commit -am "Load catalog pages in batches and drop repeated grids"
```

### Task 7: Homepage launch states

**Files:**
- Create: `lib/launch-state.ts`, `components/Custom-UI/Home-Page/LaunchPanel.tsx`, `components/Custom-UI/Home-Page/launch-content.ts`
- Modify: `app/page.tsx`, `components/Custom-UI/Home-Page/HeroSection.tsx`, `NewArrivalsSection.tsx`, `DiverseCollectionsSection.tsx`, `FeaturedBrandsSection.tsx`, `AnticipatedEventsSection.tsx`, `TopStoriesSection.tsx` (all in `components/Custom-UI/Home-Page/`), `app/auth/signup/page.tsx`, `app/auth/signup/signup-form.tsx`
- Delete: `lib/mock-data.ts`
- Test (only if the user says yes): `lib/launch-state.test.ts`

**Interfaces:**
- Produces from `lib/launch-state.ts`: `type SectionState = "loading" | "ready" | "launch"` and `sectionState(q: { isLoading: boolean; isError: boolean; data?: readonly unknown[] | null }, min: number): SectionState`. It returns loading if `isLoading`, launch if `isError` or fewer than `min` items, otherwise ready.
- Produces from `LaunchPanel.tsx`: `type LaunchAction = { label: string; href: string; variant: "default" | "outline"; signedOutOnly?: boolean }`, `type LaunchContent = { image: StaticImageData; imageAlt: string; headline: string; body: string; actions: LaunchAction[] }`, and `LaunchPanel(props: LaunchContent & { className?: string }): JSX.Element`
- Produces from `launch-content.ts`: `LAUNCH: Record<"hero" | "newArrivals" | "collections" | "brands" | "events" | "stories", LaunchContent>`
- Each of the five section components gains `launch?: LaunchContent`. When it is set, the section renders its existing heading, then `LaunchPanel`, and hides its "View More"/"View all" button.
- `HeroSection` props become `{ collections: Collection[]; state: SectionState }`.
- `SignupForm` gains `initialRole?: "customer" | "brand"` (default `"customer"`).

- [ ] **Step 1 (tests, only if the user says yes): Write the failing tests**

`lib/launch-state.test.ts`:
```ts
test("loading wins", () => expect(sectionState({ isLoading: true, isError: false }, 1)).toBe("loading"));
test("error shows the launch version", () => expect(sectionState({ isLoading: false, isError: true, data: [1, 2, 3, 4] }, 1)).toBe("launch"));
test("below the minimum shows the launch version", () => expect(sectionState({ isLoading: false, isError: false, data: [1, 2, 3] }, 4)).toBe("launch"));
test("at the minimum shows real content", () => expect(sectionState({ isLoading: false, isError: false, data: [1, 2, 3, 4] }, 4)).toBe("ready"));
```
Run `npx vitest run lib/launch-state.test.ts`. Expected: FAIL, because the module doesn't exist yet.

- [ ] **Step 2: Implement `sectionState`, `LaunchPanel` and the content**

`LaunchPanel` layout: on `md+`, a two-column card (`rounded-2xl border overflow-hidden md:h-96`). The photo takes 3/5 with a hard edge (`next/image`, `object-cover`). Text sits on the plain page background: `bg-lightBackground dark:bg-darkBackground`, with the headline `text-2xl md:text-4xl font-semibold tracking-tight`, the body and the buttons. On mobile, the photo stacks above the text. Actions use the shadcn `Button` with `asChild` + `next-view-transitions` `Link`. Actions marked `signedOutOnly` are hidden when `useAuth()` (from `components/Providers/AllProviders`) has a user.

Content. Brand CTAs go to `/auth/signup?account=brand` with `signedOutOnly: true`.

| Key | Image | Headline | Body | Actions |
| --- | --- | --- | --- | --- |
| hero | `public/Pages/Home/brand-story/variant-3-c.jpg` | Independent Nigerian fashion, all in one place. | Drape is opening its doors to the labels shaping how Nigeria dresses. | "Start selling on Drape" (default, brand CTA), "Ask Butler" → `/butler` (outline) |
| newArrivals | `public/Pages/Home/shop.jpg` | The first drops are on their way. | New pieces from independent brands land here the moment they're listed. | "List your first product" (brand CTA) |
| collections | `public/Pages/Home/brand-story/variant-4-c.jpg` | Collections tell a brand's story. | When brands publish their first collections, you'll find them here. | "Publish a collection" (brand CTA) |
| brands | `public/Pages/Home/brands.jpg` | Be one of the first brands on Drape. | We're inviting independent Nigerian labels to set up shop. | "Apply to sell" (brand CTA) |
| events | `public/Pages/Home/events.jpg` | Hosting a show, pop-up or launch? | List it on Drape and reach people who care about what you make. | "List an event" (brand CTA) |
| stories | `public/Pages/Collections/collection5.webp` | Stories are coming. | Brand stories, launch notes and style guides will be published here. | "Ask Butler for style ideas" → `/butler` (outline) |

The stories CTA goes to `/butler`, not `/shop` as the spec said, because `/shop` is empty at launch.

- [ ] **Step 3: Wire the homepage**

In `app/page.tsx`, delete the mock fallback and its import, and compute each section's state with `sectionState`. The minimums are hero (collections) 1, products 4, collections 3, brands 2, events 1, news 1. Pass `launch={LAUNCH.x}` when the state is `"launch"`. The existing `isLoading*` props keep driving the skeletons.

`HeroSection` behaviour:
- `"loading"`: a plain `bg-neutral-200 dark:bg-neutral-900` block at the hero's height.
- `"launch"`: one full-bleed slide built from `LAUNCH.hero`. It uses a flat `bg-black/55` overlay and the text block of the existing slides, and replaces the "Discover, rock!" slide.
- `"ready"`: the existing carousel.

`FeaturedBrandsSection` must render with 2 or 3 brands: hide the second pair when `brandB` of that pair is missing, rather than reading `undefined.id`. Then delete `lib/mock-data.ts`.

- [ ] **Step 4: Preselect the Brand tab from the link**

`app/auth/signup/page.tsx`: `async`, `const { account } = await searchParams`, and pass `initialRole={account === "brand" ? "brand" : "customer"}`. `signup-form.tsx`: `useState(initialRole)`.

- [ ] **Step 5: Verify**

Run: `npx tsc --noEmit && grep -rn "mock-data\|MOCK_" app components lib`
Expected: tsc exits 0; grep prints nothing. Then `npm run dev`. The user checks the homepage signed out and signed in as a customer, in light and dark. Signed out, every panel has its button; signed in, the brand buttons are gone; there are no fake items. `/auth/signup?account=brand` opens on the Brand tab.

- [ ] **Step 6: Commit**

```bash
git add -A app/page.tsx app/auth/signup components/Custom-UI/Home-Page lib
git commit -m "Replace homepage mock data with launch states"
```

### Task 8: Remove every gradient

**Files:**
- Modify: `app/brands/[brand]/page.tsx`, `app/shop/page.tsx`, `app/shop/[slugAndId]/page.tsx`, `app/news/page.tsx`, `app/news/[slugAndId]/page.tsx`, `app/butler/[chat]/chat-component.tsx`, `app/collections/page.tsx`, `app/collections/[slugAndId]/page.tsx`, `app/events/page.tsx`, `app/events/[slugAndId]/page.tsx`, `components/Custom-UI/Cards/EventSliderCard.tsx`, `components/Custom-UI/Cards/EventCard.tsx`, `components/Custom-UI/Cards/BrandCard.tsx`, `components/Custom-UI/Home-Page/ShopByCategory.tsx`, `components/Custom-UI/Home-Page/PagesBentoSection.tsx`, `components/Custom-UI/Home-Page/HeroSection.tsx`, `components/Custom-UI/Skeletons/ProductSkeleton.tsx`, `EventSkeleton.tsx`, `CollectionSkeleton.tsx`, `ArticleSkeleton.tsx` (in `components/Custom-UI/Skeletons/`)

**Interfaces:** none.

- [ ] **Step 1: Replace by kind**

1. **Text over full-bleed photos** (listing page heroes; detail page heroes; `HeroSection` "ready" slides; the matching skeletons): one flat `bg-black/55` overlay. White text on 55% black over white stays above 4.5:1.
2. **Text over card photos** (`EventCard`, `EventSliderCard`, `BrandCard` image cards, `ShopByCategory` tiles): drop the full overlay and put the text block on a solid band, `bg-black/70` with padding, at the bottom of the card. The rest of the photo stays untouched.
3. **`PagesBentoSection` tiles:** the photo fills only the side the text doesn't use (`w-1/2` or `h-1/2`, matching where the text sits now), with a hard edge, and the text sits on the plain tile background. While here, fix the alt texts that all say "Butler A.I" to name each tile's page.
4. **Tinted decorative backgrounds:**
   - Brand placeholders, product backdrop, author card and skeleton page backgrounds become `bg-neutral-100 dark:bg-neutral-900`.
   - Skeleton blocks become flat neutrals.
   - The blue-to-purple author avatar becomes `bg-neutral-200 dark:bg-neutral-800` with the initials in the page text colour.
   - Delete the colourless `bg-linear-to-br` in `chat-component.tsx`.

- [ ] **Step 2: Verify**

Run: `grep -rnE "bg-linear|bg-gradient|bg-radial|bg-conic|linear-gradient|radial-gradient|conic-gradient|\bvia-|\bfrom-(black|white|transparent|slate|gray|neutral|blue|indigo|purple|dark|light)" app components`
Expected: no output. Then `npx tsc --noEmit` exits 0. In `npm run dev`, the user checks the homepage, /shop, /events, an event detail page and /news in light and dark, and confirms that text over photos is readable.

- [ ] **Step 3: Commit**

```bash
git commit -am "Replace every gradient with flat colour"
```

### Task 9: Final checks and docs

**Files:**
- Modify: `plan/work-sequence.md`, `README.md`

- [ ] **Step 1: Full verification**

Run: `npx tsc --noEmit && npm run lint; npm run build`
Expected: tsc exits 0; lint shows only the 6 existing `react-hooks/set-state-in-effect` errors; build succeeds.

- [ ] **Step 2: Update the docs**

In `plan/work-sequence.md`, tick the pagination regression and homepage mock-fallback items and add a dated line for the rename, logo and gradient removal. In `README.md`, mention the new migration under database setup.

- [ ] **Step 3: Commit**

```bash
git commit -am "Update the work sequence and README for Drape"
```
