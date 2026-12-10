"use client";

import Image, { type StaticImageData } from "next/image";
import { Link } from "next-view-transitions";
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

export type LaunchContent = {
  image: StaticImageData;
  imageAlt: string;
  headline: string;
  body: string;
  actions: LaunchAction[];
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

// "photo" restyles the buttons for text sitting on a darkened photo.
const PHOTO_BUTTON: Record<LaunchAction["variant"], string> = {
  default: "bg-white text-black hover:bg-neutral-300",
  outline:
    "border-white bg-transparent text-white hover:bg-white hover:text-black",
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
          className={tone === "photo" ? PHOTO_BUTTON[action.variant] : undefined}
          asChild
        >
          <Link href={action.href}>{action.label}</Link>
        </Button>
      ))}
    </div>
  );
}

// A section's launch version: the photo on one side with a hard edge, the
// copy on the plain page background on the other. Stacks on mobile.
const LaunchPanel = ({
  image,
  imageAlt,
  headline,
  body,
  actions,
  className,
}: LaunchContent & { className?: string }) => (
  <div
    className={cn(
      "grid overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800 md:h-96 md:grid-cols-5",
      className,
    )}
  >
    <div className="relative h-64 md:col-span-3 md:h-full">
      <Image
        src={image}
        alt={imageAlt}
        fill
        sizes="(max-width: 768px) 100vw, 60vw"
        className="object-cover"
      />
    </div>
    <div className="flex flex-col justify-center gap-4 bg-lightBackground p-6 dark:bg-darkBackground md:col-span-2 md:p-10">
      <p className="text-2xl font-semibold tracking-tight md:text-4xl">
        {headline}
      </p>
      <p className="text-neutral-600 dark:text-neutral-400">{body}</p>
      <LaunchActions actions={actions} />
    </div>
  </div>
);

export default LaunchPanel;
