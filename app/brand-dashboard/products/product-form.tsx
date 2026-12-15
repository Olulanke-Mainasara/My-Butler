"use client";

import { useState } from "react";
import { Link, useTransitionRouter } from "next-view-transitions";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import * as z from "zod";
import Image from "next/image";
import { Truck } from "lucide-react";

import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/Shad-UI/form";
import { Input } from "@/components/Shad-UI/input";
import { toast } from "sonner";
import { Textarea } from "@/components/Shad-UI/textarea";
import { ImageUpload } from "@/components/Custom-UI/Cards/ImageUpload";
import { Checkbox } from "@/components/Shad-UI/checkbox";
import { NativeSelect } from "@/components/Custom-UI/Dashboard/NativeSelect";
import {
  FormPage,
  FormSection,
  PreviewCard,
  SubmitButton,
  ToggleRow,
} from "@/components/Custom-UI/Dashboard/FormLayout";
import { naira } from "@/components/Custom-UI/Dashboard/kit";
import { supabase } from "@/lib/supabase/client";
import { useBrandProfile } from "@/components/Providers/UserProvider";
import { generateItemSlug, invalidateTable, newId } from "@/lib/utils";
import { FeaturesInput } from "./features-input";
import { SpecificationsInput } from "./specifications-input";
import { productFormSchema } from "@/lib/forms/schemas";
import { getCategories, getCollections } from "@/lib/data/fetches";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { useQueryClient } from "@tanstack/react-query";
import { Product } from "@/types/system-types/Product";
import type { ProductVariant } from "@/types/system-types/ProductVariant";
import { StockChangedError, saveProductVariants } from "@/lib/data/mutations";
import {
  VariantsInput,
  fromVariantDrafts,
  toVariantDrafts,
  type VariantDraft,
} from "./variants-input";

type ProductFormValues = z.input<typeof productFormSchema>;
type ProductFormOutput = z.output<typeof productFormSchema>;

// A number input's value as the form keeps it: a number, or undefined while
// the box is empty (so the schema says "Enter a price" rather than a type
// error).
const asNumber = (e: React.ChangeEvent<HTMLInputElement>) =>
  Number.isNaN(e.target.valueAsNumber) ? undefined : e.target.valueAsNumber;

export function ProductForm({
  initialData,
  initialVariants,
  defaultCollectionId,
}: {
  initialData?: Product;
  initialVariants?: ProductVariant[];
  /** Pre-picks a collection, e.g. right after one was created. */
  defaultCollectionId?: string;
}) {
  const isEditMode = !!initialData;
  const router = useTransitionRouter();
  const queryClient = useQueryClient();
  const brandProfile = useBrandProfile();
  const [uploadedImageNames, setUploadedImageNames] = useState<string[] | null>(
    null,
  );
  const [variants, setVariants] = useState<VariantDraft[]>(() =>
    toVariantDrafts(initialVariants),
  );

  // Categories are global (no brand_id column on the table), so this must
  // not be filtered by brand - filtering by it previously meant this query
  // always came back empty and the dropdown never had options.
  const { data: categories } = useQuery(getCategories());
  const { data: collections } = useQuery(
    getCollections().eq("brand_id", brandProfile?.id || ""),
    {
      enabled: !!brandProfile?.id,
    },
  );

  const form = useForm<ProductFormValues, unknown, ProductFormOutput>({
    resolver: zodResolver(productFormSchema),
    defaultValues: initialData
      ? {
          name: initialData.name,
          description: initialData.description,
          price: initialData.price,
          stock_quantity: initialData.stock_quantity,
          category_id: initialData.category_id,
          collection_id: initialData.collection_id || "",
          features: initialData.features ?? [],
          specifications:
            (initialData.specifications as Record<string, string>) ?? {},
          free_shipping: initialData.free_shipping ?? false,
          warranty_years: initialData.warranty_years ?? 0,
          return_days: initialData.return_days ?? 0,
        }
      : {
          name: "",
          description: "",
          price: undefined,
          stock_quantity: undefined,
          category_id: 0,
          collection_id: defaultCollectionId ?? "",
          features: [],
          specifications: {},
          free_shipping: false,
          warranty_years: 0,
          return_days: 0,
        },
  });

  const [name, price, categoryId, freeShipping] = useWatch({
    control: form.control,
    name: ["name", "price", "category_id", "free_shipping"],
  });

  // The preview's photo: the first new upload, else the saved cover.
  const imageUrl = (imageName: string) =>
    supabase.storage.from(`products/${brandProfile?.id}`).getPublicUrl(imageName).data
      .publicUrl;
  const previewImage = uploadedImageNames?.[0]
    ? imageUrl(uploadedImageNames[0])
    : initialData?.product_images?.[0];
  const categoryName = categories?.find((c) => c.id === Number(categoryId))?.name;

  async function onSubmit(data: ProductFormOutput) {
    if (!isEditMode && !uploadedImageNames) {
      toast.error("Upload at least one photo of the product.");
      return;
    }

    const parsedVariants = fromVariantDrafts(variants);
    if (parsedVariants.error !== null) {
      toast.error(parsedVariants.error);
      return;
    }

    try {
      // Newly uploaded images replace the existing ones; if nothing new was
      // uploaded in edit mode, keep what's already there.
      const productImageUrls = uploadedImageNames
        ? uploadedImageNames.map(imageUrl)
        : (initialData?.product_images ?? []);

      // New products get their id here rather than from the DB default so
      // the slug can include it (slugs are unique across all brands).
      const productId = initialData?.id ?? newId();

      const details = {
        name: data.name,
        slug: generateItemSlug(data.name, productId),
        description: data.description,
        product_images: productImageUrls,
        price: data.price,
        category_id: data.category_id,
        collection_id: data.collection_id || null,
        features: data.features,
        specifications: data.specifications,
        free_shipping: data.free_shipping,
        warranty_years: data.warranty_years,
        return_days: data.return_days,
      };
      const payload = { ...details, stock_quantity: data.stock_quantity };

      // Sales lower stock too, so an edit only writes stock the brand changed,
      // and only if it still holds the value this form loaded.
      const { error } = isEditMode
        ? await supabase
            .from("products")
            .update(details)
            .eq("id", initialData.id)
        : await supabase
            .from("products")
            .insert([{ id: productId, ...payload }])
            .select();

      if (!error && isEditMode && form.getFieldState("stock_quantity").isDirty) {
        const { data: updated, error: stockError } = await supabase
          .from("products")
          .update({ stock_quantity: payload.stock_quantity })
          .eq("id", initialData.id)
          .eq("stock_quantity", initialData.stock_quantity)
          .select("id");
        if (stockError || !updated || updated.length === 0) {
          invalidateTable(queryClient, "products");
          toast.error(
            stockError
              ? "Failed to update the stock. Please try again."
              : "Stock changed since you opened this page, probably from a sale. Reload to see the latest before changing it.",
          );
          return;
        }
      }

      if (error) {
        toast.error(
          isEditMode
            ? "Failed to update product. Please try again."
            : "Failed to add product. Please try again.",
        );
        return;
      }

      try {
        await saveProductVariants(
          supabase,
          productId,
          parsedVariants.rows,
          (initialVariants ?? []).map((v) => ({
            id: v.id,
            stock_quantity: v.stock_quantity,
          })),
        );
      } catch (variantError) {
        invalidateTable(queryClient, "products");
        invalidateTable(queryClient, "product_variants");
        toast.error(
          variantError instanceof StockChangedError
            ? variantError.message
            : "The product saved, but its sizes and colours didn't. Try saving again.",
        );
        return;
      }

      invalidateTable(queryClient, "products");
      invalidateTable(queryClient, "product_variants");
      toast.success(isEditMode ? "Product saved." : "Product added to the shop.");
      router.push(`/brand-dashboard/products`);
    } catch {
      toast.error(
        isEditMode
          ? "Failed to update product. Please try again."
          : "Failed to create product. Please try again.",
      );
    }
  }

  const busy = form.formState.isSubmitting;
  const submit = (
    <SubmitButton
      busy={busy}
      idle={isEditMode ? "Save changes" : "Add product"}
      working={isEditMode ? "Saving" : "Adding"}
    />
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormPage
          back={{ href: "/brand-dashboard/products", label: "Products" }}
          title={isEditMode ? "Edit product." : "New product."}
          aside={isEditMode ? initialData.name : "What are you selling?"}
          saveBar={submit}
          side={
            <PreviewCard
              image={previewImage}
              eyebrow={categoryName ?? "No category yet"}
              title={name ?? ""}
              placeholderTitle="Product name"
              lines={
                <p className="flex items-center gap-2 text-neutral-600 dark:text-neutral-300">
                  <span className="font-semibold tabular-nums">
                    {typeof price === "number" ? naira(price) : "₦—"}
                  </span>
                  {freeShipping ? (
                    <span className="inline-flex items-center gap-1 text-sm text-neutral-500">
                      <Truck className="size-3.5" /> Free delivery
                    </span>
                  ) : null}
                </p>
              }
              footer={submit}
            />
          }
        >
          <FormSection title="The basics" description="What shoppers see first.">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Indigo adire shirt" {...field} disabled={busy} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="The fabric, the fit, how it's made, how to wear it."
                      className="min-h-36 xl:text-base"
                      {...field}
                      disabled={busy}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </FormSection>

          <FormSection
            title="Photos"
            description={
              isEditMode
                ? "Uploading new photos replaces the ones below. The first is the cover."
                : "Up to 5, at most 5 MB each. The first is the cover."
            }
          >
            {isEditMode &&
              !uploadedImageNames &&
              initialData.product_images &&
              initialData.product_images.length > 0 && (
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                  {initialData.product_images.slice(0, 5).map((image, index) => (
                    <div
                      key={index}
                      className="relative aspect-4/5 overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-900"
                    >
                      <Image
                        src={image || "/placeholder.svg"}
                        alt={`${initialData.name} photo ${index + 1}`}
                        fill
                        sizes="160px"
                        className="object-cover"
                      />
                      {index === 0 ? (
                        <span className="absolute top-2 left-2 rounded-full bg-white px-2 py-0.5 text-xs font-medium text-black">
                          Cover
                        </span>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            <ImageUpload
              bucketName="products"
              path={brandProfile?.id || ""}
              maxFiles={5}
              maxFileSize={5 * 1000 * 1000} // 5 MB
              onUploadSuccess={(imageNames) => setUploadedImageNames(imageNames)}
            />
          </FormSection>

          <FormSection title="Price and stock">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price (₦)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step={0.01}
                        placeholder="25000"
                        name={field.name}
                        ref={field.ref}
                        onBlur={field.onBlur}
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(asNumber(e))}
                        disabled={busy}
                      />
                    </FormControl>
                    <FormDescription>Drape&apos;s commission comes out of this.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="stock_quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>In stock</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step={1}
                        placeholder="10"
                        name={field.name}
                        ref={field.ref}
                        onBlur={field.onBlur}
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(asNumber(e))}
                        disabled={busy}
                      />
                    </FormControl>
                    <FormDescription>
                      {variants.length > 0
                        ? "Not used while the product has sizes or colours: each has its own stock."
                        : "Goes down by itself as it sells."}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="free_shipping"
              render={({ field }) => (
                <FormItem>
                  <ToggleRow
                    title="Free delivery"
                    description="Your delivery fee isn't charged when every item a customer buys from you has this."
                    control={
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={busy}
                        />
                      </FormControl>
                    }
                  />
                </FormItem>
              )}
            />
          </FormSection>

          <FormSection
            title="Sizes and colours"
            description="Add a row for each size and colour you sell, with its own stock. Leave the price empty to use the product's price. Shoppers pick one before adding to cart."
          >
            <VariantsInput value={variants} onChange={setVariants} disabled={busy} />
          </FormSection>

          <FormSection
            title="Where it shows"
            description="The category decides which shop filter and homepage tile the product appears under."
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="category_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <FormControl>
                      <NativeSelect
                        name={field.name}
                        ref={field.ref}
                        onBlur={field.onBlur}
                        value={field.value ?? 0}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                        disabled={busy}
                      >
                        <option value={0} disabled>
                          Choose a category
                        </option>
                        {categories?.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </NativeSelect>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="collection_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Collection <span className="font-normal text-neutral-500">(optional)</span>
                    </FormLabel>
                    <FormControl>
                      <NativeSelect
                        name={field.name}
                        ref={field.ref}
                        onBlur={field.onBlur}
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(e.target.value)}
                        disabled={busy}
                      >
                        <option value="">Not in a collection</option>
                        {collections?.map((collection) => (
                          <option key={collection.id} value={collection.id}>
                            {collection.name}
                          </option>
                        ))}
                      </NativeSelect>
                    </FormControl>
                    <FormDescription>
                      <Link
                        href="/brand-dashboard/collections/new"
                        className="underline underline-offset-4 hover:text-current"
                      >
                        Create a collection
                      </Link>
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </FormSection>

          <FormSection title="Details" description="Shown on the product page, under the description.">
            <FormField
              control={form.control}
              name="features"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Features</FormLabel>
                  <FormControl>
                    <FeaturesInput value={field.value ?? null} onChange={field.onChange} />
                  </FormControl>
                  <FormDescription>Short points, e.g. &quot;Hand-dyed in Abeokuta&quot;.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="specifications"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Specifications</FormLabel>
                  <FormControl>
                    <SpecificationsInput
                      value={field.value ?? {}}
                      onChange={(newSpecs) => field.onChange(newSpecs)}
                    />
                  </FormControl>
                  <FormDescription>At least one, e.g. Material: 100% cotton.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </FormSection>

          <FormSection title="Returns and warranty" description="Shown as badges on the product page. 0 means none.">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="return_days"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Returns window (days)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        step={1}
                        placeholder="0"
                        {...field}
                        value={field.value ?? 0}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        disabled={busy}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="warranty_years"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Warranty (years)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        step={1}
                        placeholder="0"
                        {...field}
                        value={field.value ?? 0}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        disabled={busy}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </FormSection>
        </FormPage>
      </form>
    </Form>
  );
}
