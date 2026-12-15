import Image from "next/image";
import { Link } from "next-view-transitions";
import { ArrowUpRight, MapPin } from "lucide-react";
import { Brand } from "@/types/system-types/Brand";
import UserAvatar from "../Avatar/UserAvatar";
import ProductImageFallback from "../Placeholders/ProductImageFallback";

/**
 * A brand: its banner with the logo overlapping the edge, then the name,
 * where it's based and a line about it. The "carousel" form is the banner
 * alone with the name over a shade.
 */
const BrandCard = ({
  item,
  form,
}: {
  item?: Brand;
  form?: "static" | "carousel";
}) => {
  if (!item) return null;

  const href = `/brands/${item.id}`;
  const cover = item.banner_image ?? item.profile_picture;

  if (form === "carousel") {
    return (
      <Link
        href={href}
        prefetch={false}
        className="group relative block h-full overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-900"
      >
        {cover ? (
          <Image
            src={cover}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <ProductImageFallback compact />
        )}
        <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/15 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 p-4 text-white">
          <UserAvatar src={item.profile_picture} name={item.name} kind="brand" size={36} />
          <p className="min-w-0 flex-1 truncate font-display text-lg font-medium">{item.name}</p>
          <ArrowUpRight className="size-5 shrink-0 transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </div>
      </Link>
    );
  }

  return (
    <Link href={href} prefetch={false} className="group block">
      <div className="relative aspect-4/3 overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-900">
        {item.banner_image ? (
          <Image
            src={item.banner_image}
            alt=""
            fill
            sizes="(max-width: 768px) 50vw, 25vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <ProductImageFallback compact />
        )}
      </div>

      <div className="relative -mt-7 px-3">
        <UserAvatar
          src={item.profile_picture}
          name={item.name}
          kind="brand"
          size={56}
          className="ring-4 ring-lightBackground transition-transform duration-300 ease-out group-hover:-translate-y-0.5 dark:ring-darkBackground"
        />
      </div>

      <div className="mt-2 space-y-1 px-1">
        <p className="flex items-center gap-1.5 font-display text-xl font-semibold tracking-tight">
          <span className="truncate">{item.name}</span>
          <ArrowUpRight className="size-4 shrink-0 opacity-0 transition-[opacity,transform,translate] duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100" />
        </p>
        {item.location && (
          <p className="flex items-center gap-1 text-sm text-neutral-500">
            <MapPin className="size-3.5 shrink-0" />
            <span className="truncate">{item.location}</span>
          </p>
        )}
        {item.description && (
          <p className="line-clamp-2 text-sm text-neutral-600 dark:text-neutral-400">
            {item.description}
          </p>
        )}
      </div>
    </Link>
  );
};

export default BrandCard;
