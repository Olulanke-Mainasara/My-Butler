import Image from "next/image";
import { Link } from "next-view-transitions";
import { ArrowRight, MapPin } from "lucide-react";
import { Brand } from "@/types/system-types/Brand";
import LoadingSkeleton from "@/components/Custom-UI/Skeletons/LoadingSkeleton";
import { Button } from "@/components/Shad-UI/button";
import UserAvatar from "../Avatar/UserAvatar";
import ProductImageFallback from "../Placeholders/ProductImageFallback";
import LaunchPanel, { type LaunchContent } from "./LaunchPanel";
import SectionHeader from "./SectionHeader";
import { cn } from "@/lib/utils";

/**
 * One featured brand: an info panel beside a large photo. Rows alternate
 * which side the photo is on; on phones the photo sits above the panel.
 */
function BrandRow({ brand, flip }: { brand: Brand; flip: boolean }) {
  const href = `/brands/${brand.id}`;
  const cover = brand.banner_image ?? brand.profile_picture;

  const photo = (
    <Link
      href={href}
      prefetch={false}
      aria-label={`Visit ${brand.name}`}
      className={cn(
        "group relative block h-72 overflow-hidden rounded-2xl bg-neutral-100 md:col-span-3 md:h-[34rem] lg:col-span-2 dark:bg-neutral-900",
        // The photo comes first in the markup so it sits above the panel on
        // phones. From md up it moves after the panel on every other row,
        // which is what makes the rows alternate.
        !flip && "md:order-last",
      )}
    >
      {cover ? (
        <Image
          src={cover}
          alt=""
          fill
          sizes="(max-width: 768px) 100vw, 66vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <ProductImageFallback name={brand.name} />
      )}
    </Link>
  );

  return (
    <div className="grid gap-4 md:grid-cols-5 md:items-center md:gap-8 lg:grid-cols-3 lg:gap-12 animate-rise-in">
      {photo}
      {/* As tall as its content and centred beside the photo, so the
          button follows straight on from the description. */}
      <div className="flex flex-col gap-8 rounded-2xl bg-neutral-100 p-6 md:col-span-2 md:p-8 lg:col-span-1 dark:bg-neutral-900">
        <div className="space-y-5">
          <UserAvatar src={brand.profile_picture} name={brand.name} kind="brand" size={56} />
          <div className="space-y-2">
            <h3 className="text-3xl font-semibold leading-tight tracking-tight md:text-4xl">
              {brand.name}
            </h3>
            {brand.location && (
              <p className="flex items-center gap-1.5 text-sm text-neutral-500">
                <MapPin className="size-4" />
                {brand.location}
              </p>
            )}
          </div>
          {brand.description && (
            <p className="line-clamp-4 text-lg leading-relaxed text-neutral-700 xl:text-xl dark:text-neutral-300">
              {brand.description}
            </p>
          )}
        </div>

        <Button size="lg" className="group h-12 w-full rounded-full text-base" asChild>
          <Link href={href} prefetch={false}>
            Visit brand
            <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-1" />
          </Link>
        </Button>
      </div>
    </div>
  );
}

const FeaturedBrandsSection = ({
  brands,
  isLoadingBrands,
  launch,
}: {
  brands: Brand[];
  isLoadingBrands: boolean;
  launch?: LaunchContent;
}) => {
  return (
    <section className="space-y-8 px-4 md:px-5">
      <SectionHeader
        title="Brands worth discovering."
        href={launch ? undefined : "/brands"}
      />

      {isLoadingBrands ? (
        <LoadingSkeleton
          length={2}
          className="md:grid-cols-1 xl:grid-cols-1"
          height="h-72 md:h-[34rem]"
        />
      ) : launch ? (
        <LaunchPanel {...launch} />
      ) : (
        <div className="space-y-10 md:space-y-16">
          {brands.slice(0, 4).map((brand, index) => (
            <BrandRow key={brand.id} brand={brand} flip={index % 2 === 1} />
          ))}
        </div>
      )}
    </section>
  );
};

export default FeaturedBrandsSection;
