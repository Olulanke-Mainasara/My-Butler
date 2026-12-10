"use client";

import Image, { type StaticImageData } from "next/image";
import {
  LaunchActions,
  useLaunchActions,
  type LaunchAction,
} from "@/components/Custom-UI/Home-Page/LaunchPanel";
import { SELL_HREF } from "@/components/Custom-UI/Home-Page/launch-content";

export type LaunchPageContent = {
  image: StaticImageData;
  imageAlt: string;
  imagePosition?: string;
  title: string;
  body: string;
  actions: LaunchAction[];
  pointsTitle: string;
  points: { title: string; body: string }[];
  gallery?: { image: StaticImageData; alt: string; position?: string }[];
  galleryTitle?: string;
};

const BRAND_ACTIONS: LaunchAction[] = [
  { label: "Apply to sell", href: SELL_HREF, variant: "default", signedOutOnly: true },
];

/** Shown only to signed-out visitors, who are the ones who can apply. */
function BrandBand() {
  const visible = useLaunchActions(BRAND_ACTIONS);
  if (visible.length === 0) return null;
  return (
    <section className="flex flex-col gap-6 rounded-2xl bg-neutral-950 p-6 text-white md:flex-row md:items-center md:justify-between md:p-12 dark:bg-neutral-900">
      <div className="max-w-xl space-y-3">
        <h2 className="text-3xl font-semibold leading-[1.05] tracking-tight md:text-5xl">
          Making something people should see?
        </h2>
        <p className="text-neutral-400">
          Drape is inviting independent Nigerian labels to set up shop. Apply, list your pieces
          and get paid through Paystack.
        </p>
      </div>
      <LaunchActions actions={BRAND_ACTIONS} tone="photo" />
    </section>
  );
}

/**
 * A catalog page's launch version, shown while launch mode is on: what the
 * page will hold, why it's worth coming back, and a way in for brands. No
 * catalog queries run behind it.
 */
export default function LaunchPage({
  image,
  imageAlt,
  imagePosition,
  title,
  body,
  actions,
  pointsTitle,
  points,
  gallery,
  galleryTitle,
}: LaunchPageContent) {
  return (
    <main className="space-y-16 px-4 pt-19 pb-10 md:space-y-24 md:px-5">
      <section className="relative h-[75dvh] min-h-[28rem] overflow-hidden rounded-2xl bg-neutral-900">
        <Image
          src={image}
          alt={imageAlt}
          fill
          priority
          sizes="100vw"
          style={{ objectPosition: imagePosition }}
          className="object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/30 to-black/5" />
        <div className="absolute inset-x-0 bottom-0 flex max-w-3xl flex-col gap-5 p-6 text-white md:p-12">
          <h1 className="text-5xl font-semibold leading-[0.95] tracking-tight md:text-7xl animate-rise-in">
            {title}
          </h1>
          <p
            className="max-w-md text-lg text-neutral-200 animate-rise-in"
            style={{ animationDelay: "120ms" }}
          >
            {body}
          </p>
          <div className="animate-rise-in" style={{ animationDelay: "220ms" }}>
            <LaunchActions actions={actions} tone="photo" />
          </div>
        </div>
      </section>

      <section className="grid gap-10 md:grid-cols-[1fr_2fr] md:gap-16">
        <h2 className="text-4xl font-semibold leading-[1.05] tracking-tight md:text-5xl">
          {pointsTitle}
        </h2>
        <ol className="grid gap-8 sm:grid-cols-3">
          {points.map((point, i) => (
            <li
              key={point.title}
              className="space-y-2 border-t pt-4 animate-rise-in"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <span className="font-display text-sm text-brandLight tabular-nums dark:text-brandDark">
                0{i + 1}
              </span>
              <p className="text-lg font-medium">{point.title}</p>
              <p className="text-neutral-600 dark:text-neutral-400">{point.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {gallery && gallery.length > 0 && (
        <section className="space-y-6">
          {galleryTitle && (
            <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">{galleryTitle}</h2>
          )}
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {gallery.map((photo, i) => (
              <div
                key={photo.alt}
                className={`group relative overflow-hidden bg-neutral-200 dark:bg-neutral-900 ${
                  i % 2 === 0 ? "aspect-3/4" : "aspect-3/4 md:mt-12"
                }`}
              >
                <Image
                  src={photo.image}
                  alt={photo.alt}
                  fill
                  sizes="(max-width: 768px) 50vw, 25vw"
                  style={{ objectPosition: photo.position }}
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      <BrandBand />
    </main>
  );
}
