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
// affiliation.
const SELL_HREF = "/auth/signup?account=brand";

export const LAUNCH: Record<
  "hero" | "newArrivals" | "collections" | "brands" | "events" | "stories",
  LaunchContent
> = {
  hero: {
    image: HeroImage,
    imageAlt: "A woman in a flowing blue coat and patterned dress standing on a Lagos street",
    headline: "Independent Nigerian fashion, all in one place.",
    body: "Drape is opening its doors to the labels shaping how Nigeria dresses.",
    actions: [
      { label: "Start selling on Drape", href: SELL_HREF, variant: "default", signedOutOnly: true },
      { label: "Ask Butler", href: "/butler", variant: "outline" },
    ],
  },
  newArrivals: {
    image: DropsImage,
    imageAlt: "A woman in a kente-print dress holding a woven fan among market baskets",
    headline: "The first drops are on their way.",
    body: "New pieces from independent brands land here the moment they're listed.",
    actions: [
      { label: "List your first product", href: SELL_HREF, variant: "default", signedOutOnly: true },
    ],
  },
  collections: {
    image: CollectionsImage,
    imageAlt: "A model in a strapless patterned dress in a studio lookbook shoot",
    headline: "Collections tell a brand's story.",
    body: "When brands publish their first collections, you'll find them here.",
    actions: [
      { label: "Publish a collection", href: SELL_HREF, variant: "default", signedOutOnly: true },
    ],
  },
  brands: {
    image: BrandsImage,
    imageAlt: "Two women in print dresses sewing fabric together in a tailoring workshop",
    headline: "Be one of the first brands on Drape.",
    body: "We're inviting independent Nigerian labels to set up shop.",
    actions: [
      { label: "Apply to sell", href: SELL_HREF, variant: "default", signedOutOnly: true },
    ],
  },
  events: {
    image: EventsImage,
    imageAlt: "A model in a blue dress and printed cape walking a runway past photographers",
    headline: "Hosting a show, pop-up or launch?",
    body: "List it on Drape and reach people who care about what you make.",
    actions: [
      { label: "List an event", href: SELL_HREF, variant: "default", signedOutOnly: true },
    ],
  },
  stories: {
    image: StoriesImage,
    imageAlt: "Portrait of a woman with an afro, turquoise beads and a printed top",
    headline: "Stories are coming.",
    body: "Brand stories, launch notes and style guides will be published here.",
    actions: [
      { label: "Ask Butler for style ideas", href: "/butler", variant: "outline" },
    ],
  },
};
