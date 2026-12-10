import { useState } from "react";
import Image from "next/image";
import { Link } from "next-view-transitions";
import { ArrowUp, ArrowDown } from "lucide-react";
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
  image: StaticImageData;
};

const rows: ProductType[][] = [
  [
    { name: "Dresses", image: DressesImage },
    { name: "Tops", image: TopsImage },
    { name: "Bottoms", image: BottomsImage },
    { name: "Outerwear", image: OuterwearImage },
    { name: "Shoes", image: ShoesImage },
    { name: "Bags", image: BagsImage },
    { name: "Jewelry", image: JewelryImage },
    { name: "Accessories", image: AccessoriesImage },
  ],
  [
    { name: "Scarves", image: ScarvesImage },
    { name: "Hats", image: HatsImage },
    { name: "Belts", image: BeltsImage },
    { name: "Sunglasses", image: SunglassesImage },
    { name: "Watches", image: WatchesImage },
    { name: "Sets", image: SetsImage },
    { name: "Loungewear", image: LoungewearImage },
    { name: "Swimwear", image: SwimwearImage },
  ],
];

function ProductTypeCard({ name, image }: ProductType) {
  return (
    <Link
      href="/shop"
      className="relative block h-72 w-full overflow-hidden rounded-xl"
    >
      <Image
        src={image}
        alt={name}
        fill
        sizes="(max-width: 767px) 50vw, 25vw"
        className="object-cover"
      />
      <p className="absolute bottom-4 left-4 rounded-lg bg-black/70 px-3 py-1.5 text-xl text-white md:text-2xl">
        {name}
      </p>
    </Link>
  );
}

export default function ShopByCategory() {
  const [api, setApi] = useState<CarouselApi>();

  return (
    <section className="px-4 md:px-5">
      <h2 className="text-3xl sm:text-5xl lg:text-6xl font-semibold tracking-tighter flex items-center justify-center gap-5 mb-6">
        Shop by{" "}
        <Button
          variant="outline"
          size="icon"
          className="rounded-full"
          onClick={() => api?.scrollPrev()}
        >
          <ArrowUp className="size-4" />
        </Button>{" "}
        category
      </h2>

      <Carousel
        opts={{ align: "start" }}
        orientation="vertical"
        setApi={setApi}
        className="h-96 md:h-152.5 w-full"
      >
        <CarouselContent className="h-full space-y-5 mt-0">
          {rows.map((row, index) => (
            <CarouselItem key={index} className="pt-0">
              <div className="grid h-full grid-cols-2 gap-4 md:grid-cols-4 md:gap-5 xl:gap-8">
                {row.map((productType) => (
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
          onClick={() => api?.scrollNext()}
        >
          <ArrowDown className="size-4" />
        </Button>
      </div>
    </section>
  );
}
