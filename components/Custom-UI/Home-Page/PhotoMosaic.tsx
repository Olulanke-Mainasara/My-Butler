import Image, { type StaticImageData } from "next/image";
import { Link } from "next-view-transitions";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

import KaftanFila from "@/public/Photos/mosaic/kaftan-fila.jpg";
import MonoSuit from "@/public/Photos/mosaic/mono-suit.jpg";
import WhiteShirtNight from "@/public/Photos/mosaic/white-shirt-night.jpg";
import AgbadaSea from "@/public/Photos/mosaic/agbada-sea.jpg";
import SuitTie from "@/public/Photos/mosaic/suit-tie.jpg";
import CreamKnit from "@/public/Photos/mosaic/cream-knit.jpg";
import CoupleGreen from "@/public/Photos/mosaic/couple-green.jpg";
import Latest from "@/public/Photos/home/tile-latest.jpg";
import Camera from "@/public/Photos/home/tile-camera.jpg";
import Butler from "@/public/Photos/home/tile-butler.jpg";
import Collections from "@/public/Photos/home/tile-collections.jpg";
import Brands from "@/public/Photos/home/tile-brands.jpg";
import Shop from "@/public/Photos/home/tile-shop.jpg";
import Events from "@/public/Photos/home/tile-events.jpg";
import Beach from "@/public/Photos/pages/collections-3.jpg";
import Headwraps from "@/public/Photos/pages/shop-2.jpg";

type Tile = {
  image: StaticImageData;
  alt: string;
  /** CSS object-position, for photos cropped hard by their tile. */
  position?: string;
  /** Tiles that open a page show its name on hover (always on touch). */
  href?: string;
  label?: string;
  /** Share of the row's height, for a tile shorter than its neighbour. */
  height?: number;
};

type Row = {
  /** Row height in the reference's units, against a half that is 676 wide. */
  h: number;
  tiles: [Tile] | [Tile, Tile];
};

// The grid is two independent halves, each a stack of rows that hold one
// wide photo or two side by side. Heights come from the reference layout,
// so both halves come out the same total height. The third right-hand row
// keeps the reference's short tile with a gap beneath it.
const HALF_WIDTH = 676;

const LEFT: Row[] = [
  {
    h: 425,
    tiles: [
      {
        image: KaftanFila,
        alt: "A man in a white kaftan and woven fila cap, arms folded",
        position: "center 30%",
      },
      {
        image: Latest,
        alt: "A woman in a bold ankara headwrap, in profile",
        href: "/news",
        label: "Latest",
      },
    ],
  },
  {
    h: 383,
    tiles: [
      {
        image: Brands,
        alt: "A tailor cutting fabric in his workshop",
        href: "/brands",
        label: "Brands",
      },
    ],
  },
  {
    h: 383,
    tiles: [
      {
        image: Events,
        alt: "Models in print outfits posing together on a lit stage",
        href: "/events",
        label: "Events",
      },
    ],
  },
  {
    h: 188,
    tiles: [
      {
        image: Butler,
        alt: "A close-up of a woman in white cat-eye sunglasses",
        position: "center 40%",
        href: "/butler",
        label: "Butler",
      },
      {
        image: MonoSuit,
        alt: "A black and white portrait of a young man in a suit",
        position: "center 22%",
      },
    ],
  },
  {
    h: 392,
    tiles: [
      {
        image: WhiteShirtNight,
        alt: "A man in a white shirt seated on a stone block at night",
      },
      {
        image: Camera,
        alt: "A woman in a printed shirt and headscarf by the water",
        href: "/camera",
        label: "Camera",
      },
    ],
  },
];

const RIGHT: Row[] = [
  {
    h: 380,
    tiles: [
      {
        image: AgbadaSea,
        alt: "A father and son in matching sky-blue agbada by the sea",
        position: "center 22%",
      },
    ],
  },
  {
    h: 189,
    tiles: [
      { image: Beach, alt: "A woman in a kente set on the beach at dusk" },
      { image: Headwraps, alt: "Three friends in matching ankara dresses and headwraps" },
    ],
  },
  {
    h: 230,
    tiles: [
      {
        image: SuitTie,
        alt: "A young man in a suit and tie against a dark wall",
        position: "center 25%",
      },
      {
        image: Shop,
        alt: "Two friends walking down a street in summer outfits",
        position: "center 35%",
        href: "/shop",
        label: "Shop",
      },
    ],
  },
  {
    h: 504,
    tiles: [
      {
        image: CreamKnit,
        alt: "A man in a cream ribbed turtleneck",
        height: 419 / 504,
      },
      {
        image: Collections,
        alt: "A model in a raffia dress in a studio",
        href: "/collections",
        label: "Collections",
      },
    ],
  },
  {
    h: 467,
    tiles: [
      {
        image: CoupleGreen,
        alt: "A couple in emerald traditional attire holding hands",
        position: "center 30%",
      },
    ],
  },
];

function MosaicTile({ tile, wide }: { tile: Tile; wide: boolean }) {
  const photo = (
    <Image
      src={tile.image}
      alt={tile.alt}
      fill
      sizes={wide ? "(max-width: 768px) 100vw, 50vw" : "(max-width: 768px) 50vw, 25vw"}
      style={{ objectPosition: tile.position }}
      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
    />
  );

  // Tiles stretch to fill their row, whose height comes from its
  // aspect-ratio; that's what gives the fill image something to fill. The
  // one shorter tile opts out with self-start and a percentage height.
  const box = cn(
    "group relative block overflow-hidden bg-neutral-200 dark:bg-neutral-900",
    wide ? "col-span-2" : "",
    tile.height && "self-start",
  );
  const style = tile.height ? { height: `${tile.height * 100}%` } : undefined;

  if (!tile.href) {
    return (
      <div className={box} style={style}>
        {photo}
      </div>
    );
  }

  return (
    <Link href={tile.href} className={cn(box, "outline-offset-2")} style={style}>
      {photo}
      {/* Fades in on hover; always shown where there's no hover. */}
      <div className="pointer-events-none absolute inset-0 flex items-end bg-linear-to-t from-black/70 via-black/10 to-transparent p-3 opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100 group-focus-visible:opacity-100 md:p-4 [@media(hover:none)]:opacity-100">
        <span className="flex translate-y-1 items-center gap-1 font-display text-lg font-medium text-white transition-transform duration-300 ease-out group-hover:translate-y-0 md:text-xl">
          {tile.label}
          <ArrowUpRight className="size-4 transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}

function Half({ rows }: { rows: Row[] }) {
  return (
    <div className="flex flex-col gap-2">
      {rows.map((row, i) => (
        <div
          key={i}
          className="grid grid-cols-2 gap-2"
          style={{ aspectRatio: `${HALF_WIDTH} / ${row.h}` }}
        >
          {row.tiles.map((tile) => (
            <MosaicTile key={tile.alt} tile={tile} wide={row.tiles.length === 1} />
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * A full-width photo grid in the spirit of a lookbook: two halves of
 * stacked rows, square corners and hairline gaps. Seven of the photos open
 * Drape's main pages.
 */
export default function PhotoMosaic() {
  return (
    <section className="space-y-6 px-4 md:px-5" aria-labelledby="mosaic-heading">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <h2
          id="mosaic-heading"
          className="text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl"
        >
          Discover, rock!
        </h2>
        <p className="max-w-sm text-neutral-600 dark:text-neutral-400">
          Shop, collections, brands, events, stories, Butler and the camera, all a tap away.
        </p>
      </div>
      <div className="grid gap-2 md:grid-cols-2">
        <Half rows={LEFT} />
        <Half rows={RIGHT} />
      </div>
    </section>
  );
}
