"use client";

import Image from "next/image";
import { Link } from "next-view-transitions";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Star,
  Truck,
} from "lucide-react";
import React, { useState } from "react";
import AddToBookmarks from "@/components/Custom-UI/Buttons/AddToBookmarks";
import { usePathname } from "next/navigation";
import { cn, convertRawPriceToReadablePrice, getItemId } from "@/lib/utils";
import AddToCart from "@/components/Custom-UI/Buttons/AddToCart";
import { getBrandsByIds, getProduct, getProductVariants } from "@/lib/data/fetches";
import type { ProductVariant } from "@/types/system-types/ProductVariant";
import { VariantPicker } from "./variant-picker";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { ItemUnavailable } from "@/components/Custom-UI/Placeholders/ItemUnavailable";
import ProductImageFallback from "@/components/Custom-UI/Placeholders/ProductImageFallback";
import { ProductSkeleton } from "@/components/Custom-UI/Skeletons/ProductSkeleton";
import { ProductReviews } from "./product-reviews";

const STEP =
  "flex size-9 items-center justify-center rounded-full transition-[background-color,transform,scale] duration-150 ease-out hover:bg-neutral-100 active:scale-90 disabled:opacity-30 dark:hover:bg-neutral-800";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 border-t pt-6">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

export default function ProductPage() {
  const pathname = usePathname();
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const productId = getItemId(pathname.split("/").pop() || "");

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);

  const { data: product, isError } = useQuery(getProduct(productId || ""), {
    enabled: !!productId,
  });
  const { data: variants } = useQuery(getProductVariants(productId || ""), {
    enabled: !!productId,
  });
  const { data: brands } = useQuery(getBrandsByIds([product?.brand_id ?? ""]), {
    enabled: !!product?.brand_id,
  });

  // isError has to be checked before !product: a failed query (deleted
  // product, brand not approved, bad link) leaves product undefined, so
  // checking !product first would show "Loading" forever.
  if (!productId || isError) {
    return (
      <ItemUnavailable
        title="This product isn't available"
        backHref="/shop"
        backLabel="Back to shop"
      />
    );
  }

  if (!product) return <ProductSkeleton />;

  // With variants, price and stock come from the chosen one; before a choice
  // the stock shown is the total across all of them.
  const hasVariants = (variants?.length ?? 0) > 0;
  const price = selectedVariant?.price_override ?? product.price;
  const stock = !hasVariants
    ? product.stock_quantity
    : selectedVariant
      ? selectedVariant.stock_quantity
      : variants!.reduce((sum, v) => sum + v.stock_quantity, 0);
  const brand = brands?.[0];
  const takingOrders = brand?.payouts_ready !== false;
  const chooseHint = variants?.some((v) => v.size) ? "Choose a size" : "Choose a colour";
  const images = product.product_images ?? [];
  const specs = Object.entries((product.specifications ?? {}) as Record<string, string>);

  const step = (by: number) =>
    setSelectedImage((i) => (i + by + images.length) % images.length);

  const trust = [
    product.free_shipping
      ? { icon: Truck, title: "Free delivery", body: "Shipped by the brand" }
      : { icon: Truck, title: "Shipped by the brand", body: "Delivery fee at checkout" },
    product.return_days && product.return_days > 0
      ? { icon: RotateCcw, title: "Easy returns", body: `Within ${product.return_days} days` }
      : product.warranty_years && product.warranty_years > 0
        ? { icon: ShieldCheck, title: "Warranty", body: `${product.warranty_years} years` }
        : null,
    { icon: Lock, title: "Secure payment", body: "Through Paystack" },
  ].filter((t): t is NonNullable<typeof t> => t !== null);

  return (
    <div className="px-4 pt-20 pb-16 md:px-5">
      <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        {/* Gallery */}
        <div className="space-y-3 lg:sticky lg:top-20 lg:self-start">
          <div className="group relative aspect-4/5 overflow-hidden rounded-2xl bg-neutral-100 dark:bg-neutral-900">
            {images.length > 0 ? (
              <AnimatePresence initial={false} mode="popLayout">
                <motion.div
                  key={selectedImage}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
                  className="absolute inset-0"
                >
                  <Image
                    src={images[selectedImage]}
                    alt={`${product.name}, photo ${selectedImage + 1} of ${images.length}`}
                    fill
                    priority={selectedImage === 0}
                    sizes="(max-width: 1024px) 100vw, 55vw"
                    className="object-cover"
                  />
                </motion.div>
              </AnimatePresence>
            ) : (
              <ProductImageFallback name={product.name} />
            )}

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous photo"
                  onClick={() => step(-1)}
                  className="absolute left-4 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-black opacity-100 shadow-sm transition-[opacity,transform,translate,scale] duration-200 ease-out active:scale-90 lg:opacity-0 lg:group-hover:opacity-100"
                >
                  <ChevronLeft className="size-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next photo"
                  onClick={() => step(1)}
                  className="absolute right-4 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-black opacity-100 shadow-sm transition-[opacity,transform,translate,scale] duration-200 ease-out active:scale-90 lg:opacity-0 lg:group-hover:opacity-100"
                >
                  <ChevronRight className="size-5" />
                </button>
                <p className="absolute right-4 bottom-4 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white tabular-nums">
                  {selectedImage + 1} / {images.length}
                </p>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-5 gap-2">
              {images.slice(0, 5).map((image, index) => (
                <button
                  key={image}
                  type="button"
                  aria-label={`Show photo ${index + 1}`}
                  aria-current={selectedImage === index}
                  onClick={() => setSelectedImage(index)}
                  className={cn(
                    "relative aspect-square overflow-hidden rounded-lg bg-neutral-100 transition-opacity duration-200 dark:bg-neutral-900",
                    selectedImage === index
                      ? "ring-2 ring-black ring-offset-2 ring-offset-lightBackground dark:ring-white dark:ring-offset-darkBackground"
                      : "opacity-60 hover:opacity-100",
                  )}
                >
                  <Image src={image} alt="" fill sizes="120px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="space-y-8">
          <div className="space-y-4">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-neutral-500">
              <Link href="/shop" className="transition-colors hover:text-current">
                Shop
              </Link>
              {brand && (
                <>
                  <span aria-hidden="true">/</span>
                  <Link
                    href={`/brands/${brand.id}`}
                    className="transition-colors hover:text-current"
                  >
                    {brand.name}
                  </Link>
                </>
              )}
            </nav>

            <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight md:text-5xl">
              {product.name}
            </h1>

            <div className="flex flex-wrap items-center gap-3">
              <span key={price} className="font-display text-3xl font-medium tabular-nums animate-rise-in">
                {convertRawPriceToReadablePrice(price)}
              </span>
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 text-xs font-medium",
                  stock > 0
                    ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                    : "bg-neutral-100 text-neutral-600 dark:bg-neutral-900 dark:text-neutral-400",
                )}
              >
                {stock > 0 ? (stock <= 5 ? `Only ${stock} left` : "In stock") : "Sold out"}
              </span>
            </div>

            {product.rating != null && product.reviews_count ? (
              <p className="flex items-center gap-2 text-sm">
                <span className="flex items-center gap-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={cn(
                        "size-4",
                        i < Math.round(product.rating || 0)
                          ? "fill-current"
                          : "text-neutral-300 dark:text-neutral-700",
                      )}
                    />
                  ))}
                </span>
                {product.rating.toFixed(1)}
                <span className="text-neutral-500">({product.reviews_count} reviews)</span>
              </p>
            ) : null}

            {product.description && (
              <p className="max-w-xl leading-relaxed text-neutral-700 dark:text-neutral-300">
                {product.description}
              </p>
            )}
          </div>

          {hasVariants && <VariantPicker variants={variants!} onSelect={setSelectedVariant} />}

          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 rounded-full border p-[5px]">
                <button
                  type="button"
                  aria-label="One fewer"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className={STEP}
                >
                  <Minus className="size-4" />
                </button>
                <span key={quantity} className="min-w-6 text-center tabular-nums animate-count-bump">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="One more"
                  disabled={stock > 0 && quantity >= stock}
                  onClick={() => setQuantity((q) => q + 1)}
                  className={STEP}
                >
                  <Plus className="size-4" />
                </button>
              </div>

              {takingOrders ? (
                <AddToCart
                  item={product}
                  quantity={quantity}
                  itemType={"product"}
                  variantId={selectedVariant?.id ?? null}
                  priceLabel={convertRawPriceToReadablePrice(price * quantity)}
                  disabledReason={
                    stock <= 0
                      ? "Sold out"
                      : hasVariants && !selectedVariant
                        ? chooseHint
                        : undefined
                  }
                />
              ) : (
                <p className="flex-1 text-sm text-neutral-500">
                  This brand isn&apos;t taking orders yet.
                </p>
              )}
              <AddToBookmarks item={product} targetType={"product"} />
            </div>
          </div>

          <ul className="grid grid-cols-3 gap-3 rounded-2xl border p-4">
            {trust.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex flex-col gap-1.5 text-sm">
                <Icon className="size-4 text-brandLight dark:text-brandDark" />
                <span className="font-medium">{title}</span>
                <span className="text-xs text-neutral-500">{body}</span>
              </li>
            ))}
          </ul>

          {product.features.length > 0 && (
            <Section title="Details">
              <ul className="flex flex-wrap gap-2">
                {product.features.map((feature) => (
                  <li key={feature} className="rounded-full bg-neutral-100 px-3 py-1.5 text-sm dark:bg-neutral-900">
                    {feature}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {specs.length > 0 && (
            <Section title="Specifications">
              <dl className="divide-y">
                {specs.map(([key, value]) => (
                  <div key={key} className="flex justify-between gap-6 py-3 text-sm">
                    <dt className="text-neutral-500 first-letter:uppercase">{key}</dt>
                    <dd className="text-right">{value}</dd>
                  </div>
                ))}
              </dl>
            </Section>
          )}

          <Section title="Reviews">
            <ProductReviews productId={product.id} />
          </Section>
        </div>
      </div>
    </div>
  );
}
