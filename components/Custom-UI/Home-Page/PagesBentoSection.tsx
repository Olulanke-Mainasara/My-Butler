import React from "react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import ButlerAIImage from "@/public/Photos/home/tile-butler.jpg";
import CollectionsImage from "@/public/Photos/home/tile-collections.jpg";
import BrandsImage from "@/public/Photos/home/tile-brands.jpg";
import NewsImage from "@/public/Photos/home/tile-latest.jpg";
import ShopImage from "@/public/Photos/home/tile-shop.jpg";
import EventsImage from "@/public/Photos/home/tile-events.jpg";
import CameraImage from "@/public/Photos/home/tile-camera.jpg";
import { Stars, Factory } from "lucide-react";
import {
  GiShirt,
  GiNewspaper,
  GiShoppingCart,
  GiTicket,
  GiPhotoCamera,
} from "react-icons/gi";
import DrapeMark from "@/components/Custom-UI/Brand/DrapeMark";
import { cn } from "@/lib/utils";

// Where the photo sits in a tile; the text takes the rest on the plain page
// background, with a hard edge between them.
type PhotoSide = "left" | "top" | "bottom";

const PHOTO_POSITION: Record<PhotoSide, string> = {
  left: "inset-y-0 left-0 w-1/2",
  top: "inset-x-0 top-0 h-3/5",
  bottom: "inset-x-0 bottom-0 h-1/2",
};

const TEXT_POSITION: Record<PhotoSide, string> = {
  left: "inset-y-0 right-0 w-1/2",
  top: "inset-x-0 bottom-0 h-2/5",
  bottom: "inset-x-0 top-0 h-1/2",
};

const TILE =
  "rounded-md border border-neutral-500 relative overflow-hidden hover:border-brandLight dark:hover:border-brandDark duration-150 group md:h-56 lg:h-72 h-48 xl:h-full";

function BentoTile({
  href,
  image,
  photoSide,
  imageClassName,
  icon,
  title,
  description,
  className,
}: {
  href: string;
  image: StaticImageData;
  photoSide: PhotoSide;
  imageClassName?: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  className: string;
}) {
  return (
    <Link href={href} className={cn(TILE, className)}>
      <div className={cn("absolute overflow-hidden", PHOTO_POSITION[photoSide])}>
        {/* Decorative: the tile's own text names the page. */}
        <Image
          src={image}
          alt=""
          fill
          sizes="(max-width: 768px) 50vw, 25vw"
          className={cn("object-cover", imageClassName)}
        />
      </div>
      <div
        className={cn(
          "absolute flex flex-col justify-center gap-1 px-4 bg-lightBackground dark:bg-darkBackground",
          TEXT_POSITION[photoSide],
        )}
      >
        <p className="text-2xl flex items-center gap-2">
          {icon}
          {title}
        </p>
        <p className="dark:text-neutral-300 dark:opacity-50 group-hover:opacity-100 duration-150 hidden lg:block">
          {description}
        </p>
      </div>
    </Link>
  );
}

const ICON = "text-brandLight dark:text-brandDark size-7 shrink-0";

const PagesBentoSection = () => {
  return (
    <section className="grid grid-cols-2 md:grid-cols-6 xl:grid-cols-8 xl:grid-rows-9 gap-5 px-5 xl:max-h-screen w-full">
      <BentoTile
        href="/butler"
        image={ButlerAIImage}
        photoSide="left"
        icon={<Stars className={ICON} />}
        title="Butler A.I"
        description="Your AI shopping assistant. Ask it for outfits, gift ideas or what's new."
        className="col-span-2 md:col-span-4 xl:row-span-3"
      />
      <BentoTile
        href="/collections"
        image={CollectionsImage}
        photoSide="top"
        icon={<GiShirt className={ICON} />}
        title="Collections"
        description="Explore collections put together by independent brands."
        className="md:col-span-2 xl:row-span-3"
      />
      <BentoTile
        href="/brands"
        image={BrandsImage}
        photoSide="bottom"
        icon={<Factory className={ICON} />}
        title="Brands"
        description="Browse independent Nigerian labels, from streetwear to aso-oke."
        className="md:col-span-2 xl:row-span-4"
      />
      <BentoTile
        href="/news"
        image={NewsImage}
        photoSide="top"
        icon={<GiNewspaper className={ICON} />}
        title="Latest"
        description="Stay updated with the newest arrivals and fashion trends."
        className="md:col-span-3 md:row-start-3 xl:col-span-2 xl:row-start-4 xl:row-span-3"
      />
      <div className="md:col-span-4 xl:col-span-4 xl:row-span-3 bg-darkBackground dark:bg-lightBackground/50 rounded-md flex items-center justify-center lg:gap-6 hover:dark:bg-white duration-150">
        <div className="md:scale-75 lg:scale-100">
          <DrapeMark
            size={112}
            className="text-white dark:text-black"
            threadClassName="stroke-brandDark dark:stroke-brandLight"
          />
        </div>
        <span className="text-[40px] md:text-5xl lg:text-7xl text-white dark:text-black hidden md:block font-semibold tracking-tighter">
          Discover, rock!
        </span>
      </div>
      <BentoTile
        href="/shop"
        image={ShopImage}
        photoSide="left"
        icon={<GiShoppingCart className={ICON} />}
        title="Shop"
        description="Browse our exclusive selection of premium products."
        className="col-span-2 md:col-span-3 xl:row-span-3"
      />
      <BentoTile
        href="/events"
        image={EventsImage}
        photoSide="left"
        icon={<GiTicket className={ICON} />}
        title="Events"
        description="Discover exclusive fashion events, trunk shows, and private shopping experiences."
        className="md:col-span-4 xl:col-span-3 xl:row-span-3"
      />
      <BentoTile
        href="/camera"
        image={CameraImage}
        photoSide="top"
        imageClassName="object-top"
        icon={<GiPhotoCamera className={ICON} />}
        title="Camera"
        description="Upload photos to get instant style recommendations."
        className="md:col-span-2 xl:col-start-7 xl:row-start-5 xl:row-span-5"
      />
    </section>
  );
};

export default PagesBentoSection;
