import type { LaunchPageContent } from "./LaunchPage";
import { SELL_HREF } from "@/components/Custom-UI/Home-Page/launch-content";

import ShopHero from "@/public/Photos/categories/tops.jpg";
import ShopGroup from "@/public/Photos/pages/shop-1.jpg";
import ShopPrintShirt from "@/public/Photos/pages/events-2.jpg";
import ShopKente from "@/public/Photos/pages/shop-4.jpg";
import ShopCorduroy from "@/public/Photos/pages/events-4.jpg";

import CollectionsHero from "@/public/Photos/pages/collections-stories.jpg";
import CollectionsGold from "@/public/Photos/pages/collections-1.jpg";
import CollectionsFloral from "@/public/Photos/pages/collections-4.jpg";
import CollectionsKnit from "@/public/Photos/pages/collections-styles.jpg";
import CollectionsHat from "@/public/Photos/categories/hats.jpg";

import BrandsHero from "@/public/Photos/home/tile-brands.jpg";
import BrandsSets from "@/public/Photos/categories/sets.jpg";
import BrandsDresses from "@/public/Photos/categories/dresses.jpg";
import BrandsJacket from "@/public/Photos/categories/outerwear.jpg";
import BrandsScarves from "@/public/Photos/categories/scarves.jpg";

import EventsHero from "@/public/Photos/home/tile-events.jpg";
import EventsKaftan from "@/public/Photos/pages/events-1.jpg";
import EventsGown from "@/public/Photos/pages/collections-2.jpg";
import EventsShades from "@/public/Photos/pages/events-3.jpg";
import EventsGele from "@/public/Photos/pages/shop-3.jpg";

import NewsHero from "@/public/Photos/pages/news-fallback.jpg";

// Launch versions of the catalog pages (see lib/launch-mode.ts). Each
// gallery mixes menswear and womenswear.
const SELL = { label: "Start selling on Drape", href: SELL_HREF, variant: "default", signedOutOnly: true } as const;
const BUTLER = { label: "Ask Butler", href: "/butler", variant: "outline" } as const;

export const LAUNCH_PAGES: Record<
  "shop" | "collections" | "brands" | "events" | "news",
  LaunchPageContent
> = {
  shop: {
    image: ShopHero,
    imageAlt: "A man in a crisp white shirt against a black backdrop",
    imagePosition: "center 20%",
    title: "The shop opens soon.",
    body: "Independent Nigerian labels are setting up their shops. The first pieces appear here the moment they're listed.",
    actions: [SELL, BUTLER],
    pointsTitle: "How shopping on Drape works.",
    points: [
      { title: "Made by independent labels", body: "Every piece comes from the brand that made it, from aso-oke to streetwear." },
      { title: "One cart, many brands", body: "Shop several labels together and pay once with Paystack." },
      { title: "Shipped by the brand", body: "Each brand sends its own pieces, and you follow every delivery from your orders." },
    ],
    galleryTitle: "A taste of what's coming.",
    gallery: [
      { image: ShopGroup, alt: "Women in matching print dresses under an orange evening sky" },
      { image: ShopPrintShirt, alt: "A man in a printed shirt and teal trousers", position: "center 20%" },
      { image: ShopKente, alt: "A woman in a kente top against a dark doorway" },
      { image: ShopCorduroy, alt: "A man in a corduroy jacket, patterned tie and sunglasses", position: "center 20%" },
    ],
  },
  collections: {
    image: CollectionsHero,
    imageAlt: "A couple in traditional Nigerian agbada and iro",
    imagePosition: "center 30%",
    title: "Collections are on their way.",
    body: "Brands will publish their collections here: whole looks, lookbooks and the stories behind them.",
    actions: [
      { label: "Publish a collection", href: SELL_HREF, variant: "default", signedOutOnly: true },
      BUTLER,
    ],
    pointsTitle: "What a collection gives you.",
    points: [
      { title: "Whole looks, not just pieces", body: "See how a brand means its pieces to be worn together." },
      { title: "The story behind it", body: "The inspiration, the fabric and the people who made it." },
      { title: "Shop the lookbook", body: "Every piece in a collection links straight to its product page." },
    ],
    galleryTitle: "Looks we can't wait to see.",
    gallery: [
      { image: CollectionsGold, alt: "Women in matching gold tops and print skirts" },
      { image: CollectionsFloral, alt: "A man in a floral-print shirt lying on red sand" },
      { image: CollectionsKnit, alt: "A woman in a bold green knit and colour-block trousers" },
      { image: CollectionsHat, alt: "An older man in a bucket hat and green sunglasses", position: "center 30%" },
    ],
  },
  brands: {
    image: BrandsHero,
    imageAlt: "A tailor cutting fabric in his workshop",
    title: "Be one of the first brands on Drape.",
    body: "We're inviting independent Nigerian labels to set up shop, and this directory will introduce every one of them.",
    actions: [
      { label: "Apply to sell", href: SELL_HREF, variant: "default", signedOutOnly: true },
      BUTLER,
    ],
    pointsTitle: "From application to first sale.",
    points: [
      { title: "Apply", body: "Tell us about your label. We review every brand by hand." },
      { title: "Set up shop", body: "Add products, collections and events from your dashboard." },
      { title: "Get paid", body: "Paystack sends your share of every order straight to your bank." },
    ],
    galleryTitle: "Every lane, from tailoring to streetwear.",
    gallery: [
      { image: BrandsSets, alt: "A man in a matching print shirt and trousers" },
      { image: BrandsDresses, alt: "A woman in a green and white print dress against a mustard wall" },
      { image: BrandsJacket, alt: "A man in a leather jacket with a patterned bag", position: "center 30%" },
      { image: BrandsScarves, alt: "A woman in a blue headwrap and pearls" },
    ],
  },
  events: {
    image: EventsHero,
    imageAlt: "Models in print outfits posing together on a lit stage",
    title: "Events are coming to Drape.",
    body: "Runway shows, pop-ups and launch parties from independent brands will be listed here.",
    actions: [
      { label: "List an event", href: SELL_HREF, variant: "default", signedOutOnly: true },
      BUTLER,
    ],
    pointsTitle: "Never miss a show.",
    points: [
      { title: "Shows, pop-ups and launches", body: "Everything independent brands are hosting, in one place." },
      { title: "Tickets in one tap", body: "Each event links straight to its tickets or RSVP." },
      { title: "On your calendar", body: "Save the events you like and find them all in your calendar." },
    ],
    galleryTitle: "Dressed for the occasion.",
    gallery: [
      { image: EventsKaftan, alt: "A young man in a grey kaftan with embroidered trim", position: "center 20%" },
      { image: EventsGown, alt: "A woman in a brown sequined gown and matching gele" },
      { image: EventsShades, alt: "Black and white portrait in oversized white sunglasses" },
      { image: EventsGele, alt: "A woman in an olive gele and embellished dress" },
    ],
  },
  news: {
    image: NewsHero,
    imageAlt: "Shelves of folded ankara fabric in every colour",
    title: "Stories are coming.",
    body: "Brand stories, launch notes and style guides from the labels on Drape.",
    actions: [{ label: "Ask Butler for style ideas", href: "/butler", variant: "default" }],
    pointsTitle: "What you'll read here.",
    points: [
      { title: "Brand stories", body: "Meet the people behind the labels and how they work." },
      { title: "Launch notes", body: "Be first to hear about new drops, collections and shows." },
      { title: "Style guides", body: "How to wear what you love, from owambe to office." },
    ],
  },
};
