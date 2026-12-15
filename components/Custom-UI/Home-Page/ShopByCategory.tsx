import { useCallback, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { Link } from "next-view-transitions";
import { ArrowUp, ArrowDown, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/Shad-UI/button";
import {
  Carousel,
  CarouselApi,
  CarouselContent,
  CarouselItem,
} from "@/components/Shad-UI/carousel";
import type { StaticImageData } from "next/image";

import DressesImage from "@/public/Photos/categories/dresses.jpg";
import TopsImage from "@/public/Photos/categories/tops.jpg";
import BottomsImage from "@/public/Photos/categories/bottoms.jpg";
import OuterwearImage from "@/public/Photos/categories/outerwear.jpg";
import ShoesImage from "@/public/Photos/categories/shoes.jpg";
import BagsImage from "@/public/Photos/categories/bags.jpg";
import JewelryImage from "@/public/Photos/categories/jewelry.jpg";
import AccessoriesImage from "@/public/Photos/categories/accessories.jpg";
import ScarvesImage from "@/public/Photos/categories/scarves.jpg";
import HatsImage from "@/public/Photos/categories/hats.jpg";
import BeltsImage from "@/public/Photos/categories/belts.jpg";
import SunglassesImage from "@/public/Photos/categories/sunglasses.jpg";
import WatchesImage from "@/public/Photos/categories/watches.jpg";
import SetsImage from "@/public/Photos/categories/sets.jpg";
import LoungewearImage from "@/public/Photos/categories/loungewear.jpg";
import SwimwearImage from "@/public/Photos/categories/swimwear.jpg";

type ProductType = {
  name: string;
  /** The category's slug in the database; the tile opens /shop?category=<slug>. */
  slug: string;
  image: StaticImageData;
};

// Pages of four, in the categories table's sort_order. Each slug must match
// a category in the database (see the match_categories_to_shop_tiles
// migration), or its tile opens an empty shop. A phone shows one page as a
// 2×2 grid; md and up lays each page out as a row of four and shows two
// pages at once (a 4×2 grid).
const pages: ProductType[][] = [
  [
    { name: "Dresses", slug: "dresses", image: DressesImage },
    { name: "Tops", slug: "tops", image: TopsImage },
    { name: "Bottoms", slug: "bottoms", image: BottomsImage },
    { name: "Outerwear", slug: "outerwear", image: OuterwearImage },
  ],
  [
    { name: "Shoes", slug: "shoes", image: ShoesImage },
    { name: "Bags", slug: "bags", image: BagsImage },
    { name: "Jewellery", slug: "jewellery", image: JewelryImage },
    { name: "Accessories", slug: "accessories", image: AccessoriesImage },
  ],
  [
    { name: "Scarves", slug: "scarves", image: ScarvesImage },
    { name: "Hats", slug: "hats", image: HatsImage },
    { name: "Belts", slug: "belts", image: BeltsImage },
    { name: "Sunglasses", slug: "sunglasses", image: SunglassesImage },
  ],
  [
    { name: "Watches", slug: "watches", image: WatchesImage },
    { name: "Sets", slug: "sets", image: SetsImage },
    { name: "Loungewear", slug: "loungewear", image: LoungewearImage },
    { name: "Swimwear", slug: "swimwear", image: SwimwearImage },
  ],
];

// A vertical carousel would take over the swipe people use to scroll the
// page, so phones move it with the arrows only. From md up, mouse drag is
// back on and each step moves both visible pages.
const CAROUSEL_OPTIONS = {
  align: "start",
  watchDrag: false,
  breakpoints: {
    "(min-width: 48rem)": { watchDrag: true, slidesToScroll: 2 },
  },
} as const;

function ProductTypeCard({ name, slug, image }: ProductType) {
  return (
    <Link
      href={`/shop?category=${slug}`}
      className="group relative block h-full w-full overflow-hidden rounded-xl"
    >
      <Image
        src={image}
        alt=""
        fill
        sizes="(max-width: 767px) 50vw, 25vw"
        className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
      />
      <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/10 to-transparent" />
      <p className="absolute bottom-4 left-4 flex items-center gap-1.5 font-display text-xl font-medium text-white md:text-2xl">
        {name}
        <ArrowUpRight className="size-5 opacity-0 transition-[opacity,transform,translate] duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100" />
      </p>
    </Link>
  );
}

export default function ShopByCategory() {
  const [api, setApi] = useState<CarouselApi>();

  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!api) return () => {};
      api.on("select", onChange);
      api.on("reInit", onChange);
      return () => {
        api.off("select", onChange);
        api.off("reInit", onChange);
      };
    },
    [api],
  );
  const canScrollPrev = useSyncExternalStore(
    subscribe,
    () => api?.canScrollPrev() ?? false,
    () => false,
  );
  const canScrollNext = useSyncExternalStore(
    subscribe,
    () => api?.canScrollNext() ?? true,
    () => true,
  );

  return (
    <section className="px-4 md:px-5">
      <h2 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight flex items-center justify-center gap-3 sm:gap-5 mb-8">
        Shop by{" "}
        <Button
          variant="outline"
          size="icon"
          className="rounded-full"
          aria-label="Previous categories"
          disabled={!canScrollPrev}
          onClick={() => api?.scrollPrev()}
        >
          <ArrowUp className="size-4" />
        </Button>{" "}
        category
      </h2>

      {/* Phone height is worked out from the width so a 2×2 page of 3:4
          cards fits exactly: two cards tall plus the row gap and the slide's
          top padding. */}
      <Carousel
        opts={CAROUSEL_OPTIONS}
        orientation="vertical"
        setApi={setApi}
        className="h-[calc((100vw-3rem)*4/3+2rem)] md:h-152.5 w-full"
      >
        <CarouselContent className="h-full md:-mt-5 xl:-mt-8">
          {pages.map((page, index) => (
            <CarouselItem
              key={index}
              className="md:basis-1/2 md:pt-5 xl:pt-8"
            >
              <div className="grid h-full grid-cols-2 grid-rows-2 gap-4 md:grid-cols-4 md:grid-rows-1 md:gap-5 xl:gap-8">
                {page.map((productType) => (
                  <ProductTypeCard key={productType.name} {...productType} />
                ))}
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      <div className="mt-6 flex justify-center">
        <Button
          variant="outline"
          size="icon"
          className="rounded-full"
          aria-label="More categories"
          disabled={!canScrollNext}
          onClick={() => api?.scrollNext()}
        >
          <ArrowDown className="size-4" />
        </Button>
      </div>
    </section>
  );
}
