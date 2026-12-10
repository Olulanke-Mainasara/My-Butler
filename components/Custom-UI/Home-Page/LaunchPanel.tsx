"use client";

import Image, { type StaticImageData } from "next/image";
import { Link } from "next-view-transitions";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/Shad-UI/button";
import { useAuth, useAuthReady } from "@/components/Providers/AllProviders";
import { cn } from "@/lib/utils";

export type LaunchAction = {
  label: string;
  href: string;
  variant: "default" | "outline";
  /** Brand-signup buttons: hidden from signed-in users, whom signup would turn away. */
  signedOutOnly?: boolean;
};

/**
 * How a launch section is laid out, so consecutive sections don't repeat:
 * - split: photo left, copy right;
 * - split-reverse: copy left, photo right;
 * - overlay: one wide photo with the copy over a dark scrim;
 * - band: a solid dark band with numbered points beside a photo.
 */
export type LaunchLayout = "split" | "split-reverse" | "overlay" | "band";

export type LaunchContent = {
  image: StaticImageData;
  imageAlt: string;
  /** CSS object-position for the photo, e.g. "center 20%". */
  imagePosition?: string;
  /** The hero's headline. Sections show only their own section heading. */
  headline?: string;
  body: string;
  actions: LaunchAction[];
  layout?: LaunchLayout;
  /** Short numbered points; shown by the band and split layouts. */
  points?: { title: string; body: string }[];
};

// Visible actions for the current visitor. Signed-out-only actions wait for
// auth to settle so they don't flash for signed-in users.
export function useLaunchActions(actions: LaunchAction[]) {
  const user = useAuth();
  const authReady = useAuthReady();
  return actions.filter(
    (action) => !action.signedOutOnly || (authReady && !user),
  );
}

// "photo" restyles the buttons for text sitting on a darkened photo or band.
const PHOTO_BUTTON: Record<LaunchAction["variant"], string> = {
  default: "bg-white text-black hover:bg-neutral-200",
  outline:
    "border-white/60 bg-transparent text-white hover:border-white hover:bg-white hover:text-black dark:border-white/60 dark:bg-transparent",
};

export function LaunchActions({
  actions,
  tone = "page",
}: {
  actions: LaunchAction[];
  tone?: "page" | "photo";
}) {
  const visible = useLaunchActions(actions);
  if (visible.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-3">
      {visible.map((action) => (
        <Button
          key={action.href + action.label}
          variant={action.variant}
          className={cn(
            "group h-11 rounded-full px-5",
            tone === "photo" && PHOTO_BUTTON[action.variant],
          )}
          asChild
        >
          <Link href={action.href}>
            {action.label}
            <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
          </Link>
        </Button>
      ))}
    </div>
  );
}

function Points({
  points,
  tone = "page",
  className,
}: {
  points: NonNullable<LaunchContent["points"]>;
  tone?: "page" | "photo";
  className?: string;
}) {
  return (
    <ol className={cn("grid gap-5", className)}>
      {points.map((point, i) => (
        <li key={point.title} className="space-y-1.5">
          <span
            className={cn(
              "font-display text-sm tabular-nums",
              tone === "photo" ? "text-brandDark" : "text-brandLight dark:text-brandDark",
            )}
          >
            0{i + 1}
          </span>
          <p className="font-medium">{point.title}</p>
          <p
            className={cn(
              "text-sm",
              tone === "photo" ? "text-neutral-400" : "text-neutral-600 dark:text-neutral-400",
            )}
          >
            {point.body}
          </p>
        </li>
      ))}
    </ol>
  );
}

function Photo({
  image,
  imageAlt,
  imagePosition,
  sizes,
  className,
}: Pick<LaunchContent, "image" | "imageAlt" | "imagePosition"> & {
  sizes: string;
  className?: string;
}) {
  return (
    <div className={cn("group/photo relative overflow-hidden", className)}>
      <Image
        src={image}
        alt={imageAlt}
        fill
        sizes={sizes}
        style={{ objectPosition: imagePosition }}
        className="object-cover transition-transform duration-700 ease-out group-hover/photo:scale-[1.03]"
      />
    </div>
  );
}

/** A homepage section's launch version, shown until it has real items. */
const LaunchPanel = ({
  image,
  imageAlt,
  imagePosition,
  body,
  actions,
  points,
  layout = "split",
  className,
}: LaunchContent & { className?: string }) => {
  if (layout === "overlay") {
    return (
      <div
        className={cn(
          "relative h-[28rem] overflow-hidden rounded-2xl md:h-[34rem] animate-rise-in",
          className,
        )}
      >
        <Photo
          image={image}
          imageAlt={imageAlt}
          imagePosition={imagePosition}
          sizes="100vw"
          className="absolute inset-0"
        />
        {/* Shade rises from the bottom so the copy reads on any photo. */}
        <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/85 via-black/35 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex max-w-2xl flex-col gap-4 p-6 text-white md:p-12">
          <p className="max-w-xl text-2xl leading-snug md:text-3xl">{body}</p>
          <LaunchActions actions={actions} tone="photo" />
        </div>
      </div>
    );
  }

  if (layout === "band") {
    return (
      <div
        className={cn(
          "grid overflow-hidden rounded-2xl bg-neutral-950 text-white md:grid-cols-5 dark:bg-neutral-900 animate-rise-in",
          className,
        )}
      >
        <div className="flex flex-col justify-between gap-10 p-6 md:col-span-3 md:p-12">
          <p className="max-w-xl text-2xl leading-snug md:text-3xl">{body}</p>
          {points && <Points points={points} tone="photo" className="sm:grid-cols-3" />}
          <LaunchActions actions={actions} tone="photo" />
        </div>
        <Photo
          image={image}
          imageAlt={imageAlt}
          imagePosition={imagePosition}
          sizes="(max-width: 768px) 100vw, 40vw"
          className="h-72 md:col-span-2 md:h-full"
        />
      </div>
    );
  }

  const reverse = layout === "split-reverse";
  return (
    <div
      className={cn(
        "grid gap-6 md:grid-cols-2 md:gap-10 lg:gap-16 animate-rise-in",
        className,
      )}
    >
      <Photo
        image={image}
        imageAlt={imageAlt}
        imagePosition={imagePosition}
        sizes="(max-width: 768px) 100vw, 50vw"
        className={cn("h-80 rounded-2xl md:h-[32rem]", reverse && "md:order-2")}
      />
      <div className="flex flex-col justify-center gap-5">
        <p className="max-w-xl text-2xl leading-snug md:text-3xl">{body}</p>
        {points && (
          <div className="py-2">
            <Points points={points} className="gap-4" />
          </div>
        )}
        <LaunchActions actions={actions} />
      </div>
    </div>
  );
};

export default LaunchPanel;
