import type { LaunchContent } from "./LaunchPanel";
import HeroImage from "@/public/Photos/home/hero-lagos-blue-coat.jpg";
import DropsImage from "@/public/Photos/home/launch-new-arrivals.jpg";
import CollectionsImage from "@/public/Photos/home/launch-collections.jpg";
import BrandsImage from "@/public/Photos/home/launch-brands.jpg";
import EventsImage from "@/public/Photos/home/launch-events-runway.jpg";
import StoriesImage from "@/public/Photos/home/launch-stories.jpg";

// Copy and photography for each homepage section's launch version. Brand
// calls to action open signup on the Brand tab. Photos are African fashion
// photography (credits in public/Photos/CREDITS.md); none show another
// brand's logo or storefront, which next to "sell on Drape" would imply an
// affiliation. Consecutive sections use different layouts so the page
// doesn't read as one panel repeated.
export const SELL_HREF = "/auth/signup?account=brand";

export const LAUNCH: Record<
  "hero" | "newArrivals" | "collections" | "brands" | "events" | "stories",
  LaunchContent
> = {
  hero: {
    image: HeroImage,
    imageAlt: "A woman in a flowing blue coat and patterned dress standing on a Lagos street",
    // She stands right of centre in a 3:2 photo; a centred crop on a portrait
    // phone shows only the empty street. 30% down keeps her head in on
    // ultra-wide screens, which crop top and bottom instead.
    imagePosition: "82% 30%",
    headline: "Independent Nigerian fashion, all in one place.",
    body: "Drape is opening its doors to the labels shaping how Nigeria dresses.",
    actions: [
      { label: "Start selling on Drape", href: SELL_HREF, variant: "default", signedOutOnly: true },
      { label: "Ask Butler", href: "/butler", variant: "outline" },
    ],
  },
  newArrivals: {
    layout: "split",
    image: DropsImage,
    imageAlt: "A man in a red and gold dashiki adjusting his cap among trees",
    imagePosition: "center 30%",
    body: "The first drops are on their way. New pieces from independent brands land here the moment they're listed.",
    points: [
      { title: "Straight from the label", body: "Every piece is listed and shipped by the brand that made it." },
      { title: "One cart, many brands", body: "Shop several labels and pay once with Paystack." },
    ],
    actions: [
      { label: "List your first product", href: SELL_HREF, variant: "default", signedOutOnly: true },
    ],
  },
  collections: {
    layout: "overlay",
    image: CollectionsImage,
    imageAlt: "A model in a strapless patterned dress in a studio lookbook shoot",
    imagePosition: "center 25%",
    body: "Collections tell a brand's story. When labels publish their first lookbooks, you'll find them here.",
    actions: [
      { label: "Publish a collection", href: SELL_HREF, variant: "default", signedOutOnly: true },
    ],
  },
  brands: {
    layout: "band",
    image: BrandsImage,
    imageAlt: "Two women in print dresses sewing fabric together in a tailoring workshop",
    body: "We're inviting independent Nigerian labels to set up shop. Be one of the first brands on Drape.",
    points: [
      { title: "Apply", body: "Tell us about your label. We review every brand by hand." },
      { title: "Set up shop", body: "Add products, collections and events from your dashboard." },
      { title: "Get paid", body: "Paystack sends your share of every order to your bank." },
    ],
    actions: [
      { label: "Apply to sell", href: SELL_HREF, variant: "default", signedOutOnly: true },
    ],
  },
  events: {
    layout: "overlay",
    image: EventsImage,
    imageAlt: "A model in a blue dress and printed cape walking a runway past photographers",
    body: "Hosting a show, pop-up or launch? List it on Drape and reach people who care about what you make.",
    actions: [
      { label: "List an event", href: SELL_HREF, variant: "default", signedOutOnly: true },
    ],
  },
  stories: {
    layout: "split-reverse",
    image: StoriesImage,
    imageAlt: "A couple in Lagos, she in a pink gown and white sunglasses, he in a blue suit and cap",
    imagePosition: "center 35%",
    body: "Brand stories, launch notes and style guides from the labels on Drape are coming soon.",
    actions: [
      { label: "Ask Butler for style ideas", href: "/butler", variant: "outline" },
    ],
  },
};
