import type { LaunchContent } from "./LaunchPanel";
import HeroImage from "@/public/Pages/Home/brand-story/variant-3-c.jpg";
import DropsImage from "@/public/Pages/Home/camera.jpg";
import CollectionsImage from "@/public/Pages/Home/brand-story/variant-4-c.jpg";
import BrandsImage from "@/public/Pages/Collections/collection.webp";
import EventsImage from "@/public/Pages/Home/events.jpg";
import StoriesImage from "@/public/Pages/Collections/collection5.webp";

// Copy and photography for each homepage section's launch version. Brand
// calls to action open signup on the Brand tab. Photos showing real brands'
// storefronts or logos (Home/brands.jpg, Collections/collection6.jpg) are
// deliberately not used here: next to "sell on Drape" they would imply an
// affiliation.
const SELL_HREF = "/auth/signup?account=brand";

export const LAUNCH: Record<
  "hero" | "newArrivals" | "collections" | "brands" | "events" | "stories",
  LaunchContent
> = {
  hero: {
    image: HeroImage,
    imageAlt: "Portrait of a woman in a black blazer, chin resting on her hand",
    headline: "Independent Nigerian fashion, all in one place.",
    body: "Drape is opening its doors to the labels shaping how Nigeria dresses.",
    actions: [
      { label: "Start selling on Drape", href: SELL_HREF, variant: "default", signedOutOnly: true },
      { label: "Ask Butler", href: "/butler", variant: "outline" },
    ],
  },
  newArrivals: {
    image: DropsImage,
    imageAlt: "A pink sweatshirt printed with the words Love will save us",
    headline: "The first drops are on their way.",
    body: "New pieces from independent brands land here the moment they're listed.",
    actions: [
      { label: "List your first product", href: SELL_HREF, variant: "default", signedOutOnly: true },
    ],
  },
  collections: {
    image: CollectionsImage,
    imageAlt: "A gold locket necklace resting on a cream knit",
    headline: "Collections tell a brand's story.",
    body: "When brands publish their first collections, you'll find them here.",
    actions: [
      { label: "Publish a collection", href: SELL_HREF, variant: "default", signedOutOnly: true },
    ],
  },
  brands: {
    image: BrandsImage,
    imageAlt: "Five men in layered street-style outfits walking down a city street",
    headline: "Be one of the first brands on Drape.",
    body: "We're inviting independent Nigerian labels to set up shop.",
    actions: [
      { label: "Apply to sell", href: SELL_HREF, variant: "default", signedOutOnly: true },
    ],
  },
  events: {
    image: EventsImage,
    imageAlt: "A model in an embellished gown walking a runway past a seated audience",
    headline: "Hosting a show, pop-up or launch?",
    body: "List it on Drape and reach people who care about what you make.",
    actions: [
      { label: "List an event", href: SELL_HREF, variant: "default", signedOutOnly: true },
    ],
  },
  stories: {
    image: StoriesImage,
    imageAlt: "Gold necklaces, rings and earrings laid out on a cream background",
    headline: "Stories are coming.",
    body: "Brand stories, launch notes and style guides will be published here.",
    actions: [
      { label: "Ask Butler for style ideas", href: "/butler", variant: "outline" },
    ],
  },
};
