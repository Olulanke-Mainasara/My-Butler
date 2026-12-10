import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import DrapeLogo from "@/components/Custom-UI/Brand/DrapeLogo";
import { cn } from "@/lib/utils";

// Full-screen split used by every auth page: a photo fills one half (a short
// band on phones) and the content sits on the plain page background. The
// photo stays in view while long forms (brand signup) scroll.
export default function AuthSplitLayout({
  image,
  imageAlt,
  wide = false,
  children,
}: {
  image: StaticImageData;
  imageAlt: string;
  /** Wider content column for long forms. */
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-svh md:grid-cols-2">
      <div className="h-44 md:sticky md:top-0 md:h-svh md:self-start">
        {/* next/image `fill` needs a relative parent; the outer box is the
            one that sticks on desktop. */}
        <div className="relative h-full w-full">
          <Image
            src={image}
            alt={imageAlt}
            fill
            priority
            placeholder="blur"
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover object-top"
          />
        </div>
      </div>
      <div className="flex flex-col px-6 py-8 md:px-12 md:py-10">
        <Link href="/" aria-label="Drape home" className="w-fit">
          <DrapeLogo size={30} />
        </Link>
        <div
          className={cn(
            "mx-auto flex w-full flex-1 flex-col justify-center py-10",
            wide ? "max-w-md" : "max-w-sm",
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export function AuthHeading({
  title,
  description,
}: {
  title: string;
  description?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      {description ? (
        <p className="text-neutral-600 dark:text-neutral-400">{description}</p>
      ) : null}
    </div>
  );
}
