"use client";

import { useState } from "react";
import { useTransitionRouter } from "next-view-transitions";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import * as z from "zod";
import Image from "next/image";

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
import { NativeSelect } from "@/components/Custom-UI/Dashboard/NativeSelect";
import {
  FormPage,
  FormSection,
  PreviewCard,
  SubmitButton,
} from "@/components/Custom-UI/Dashboard/FormLayout";
import { ImageUpload } from "@/components/Custom-UI/Cards/ImageUpload";
import { supabase } from "@/lib/supabase/client";
import { useBrandProfile } from "@/components/Providers/UserProvider";
import { generateItemSlug, invalidateTable, newId } from "@/lib/utils";
import { collectionFormSchema } from "@/lib/forms/schemas";
import { getCategories } from "@/lib/data/fetches";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { useQueryClient } from "@tanstack/react-query";
import { Collection } from "@/types/system-types/Collection";

type CollectionFormValues = z.infer<typeof collectionFormSchema>;

export function CollectionForm({ initialData }: { initialData?: Collection }) {
  const isEditMode = !!initialData;
  const router = useTransitionRouter();
  const queryClient = useQueryClient();
  const brandProfile = useBrandProfile();
  const [uploadedImageName, setUploadedImageName] = useState<string | null>(
    null,
  );

  // Categories are global (no brand_id column on the table) - unfiltered.
  const { data: categories } = useQuery(getCategories());

  const form = useForm<CollectionFormValues>({
    resolver: zodResolver(collectionFormSchema),
    defaultValues: initialData
      ? {
          name: initialData.name,
          description: initialData.description ?? "",
          category_id: initialData.category_id ?? 0,
          display_image: initialData.display_image ?? "",
        }
      : {
          name: "",
          description: "",
          category_id: 0,
          display_image: "",
        },
  });

  async function onSubmit(data: CollectionFormValues) {
    if (!isEditMode && !uploadedImageName) {
      toast.info("Upload a cover photo for the collection.");
      return;
    }

    try {
      const displayImageUrl = uploadedImageName
        ? supabase.storage
            .from(`collections/${brandProfile?.id}`)
            .getPublicUrl(uploadedImageName).data.publicUrl
        : (initialData?.display_image ?? "");

      // New collections get their id here rather than from the DB default
      // so the slug can include it, matching products, events, and articles.
      const collectionId = initialData?.id ?? newId();

      const payload = {
        name: data.name,
        slug: generateItemSlug(data.name, collectionId),
        description: data.description,
        category_id: data.category_id,
        display_image: displayImageUrl,
        updated_at: new Date().toISOString(),
      };

      const { data: collectionData, error } = isEditMode
        ? await supabase
            .from("collections")
            .update(payload)
            .eq("id", initialData.id)
            .select()
            .single()
        : await supabase
            .from("collections")
            .insert([
              {
                id: collectionId,
                ...payload,
                created_at: new Date().toISOString(),
              },
            ])
            .select()
            .single();

      if (error) {
        toast.error(
          isEditMode
            ? "Failed to update collection. Please try again."
            : "Failed to create collection. Please try again.",
        );
        return;
      }

      invalidateTable(queryClient, "collections");

      if (isEditMode) {
        toast.success("Collection saved.");
        router.push("/brand-dashboard/collections");
      } else {
        toast.success("Collection created. Add its first product.");
        router.push(`/brand-dashboard/products/new?collection=${collectionData.id}`);
      }
    } catch {
      toast.error(
        isEditMode
          ? "Failed to update collection. Please try again."
          : "Failed to create collection. Please try again.",
      );
    }
  }

  const [name, description, categoryId] = useWatch({
    control: form.control,
    name: ["name", "description", "category_id"],
  });
  const previewImage = uploadedImageName
    ? supabase.storage.from(`collections/${brandProfile?.id}`).getPublicUrl(uploadedImageName).data
        .publicUrl
    : initialData?.display_image;
  const categoryName = categories?.find((c) => c.id === Number(categoryId))?.name;

  const busy = form.formState.isSubmitting;
  const submit = (
    <SubmitButton
      busy={busy}
      idle={isEditMode ? "Save changes" : "Create collection"}
      working={isEditMode ? "Saving" : "Creating"}
    />
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormPage
          back={{ href: "/brand-dashboard/collections", label: "Collections" }}
          title={isEditMode ? "Edit collection." : "New collection."}
          aside={isEditMode ? initialData.name : "A drop, a season, an occasion."}
          saveBar={submit}
          side={
            <PreviewCard
              image={previewImage}
              imageAspect="aspect-4/3"
              eyebrow={categoryName ?? "No category yet"}
              title={name ?? ""}
              placeholderTitle="Collection name"
              lines={
                description ? (
                  <p className="line-clamp-3 text-sm text-neutral-500">{description}</p>
                ) : null
              }
              footer={submit}
            />
          }
        >
          <FormSection title="The basics" description="Shown on the collection's page in the shop.">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Harmattan Drop, Sunday Best" {...field} disabled={busy} />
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
                  <FormLabel>
                    Story <span className="font-normal text-neutral-500">(optional)</span>
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="What ties these pieces together: the theme, the fabric, the moment it's for."
                      className="min-h-28 resize-none xl:text-base"
                      {...field}
                      disabled={busy}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="category_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  <FormControl>
                    <NativeSelect
                      value={field.value}
                      onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                      onBlur={field.onBlur}
                      name={field.name}
                      ref={field.ref}
                      disabled={busy}
                      wrapperClassName="sm:max-w-xs"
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
                  <FormDescription>
                    What most of it is. Shoppers filter collections by this.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </FormSection>

          <FormSection
            title="Cover photo"
            description={
              isEditMode
                ? "Upload a new one to replace it. Wide works best, 1200 × 900 or larger, up to 5 MB."
                : "Wide works best, 1200 × 900 or larger, up to 5 MB."
            }
          >
            {isEditMode && !uploadedImageName && initialData.display_image && (
              <div className="relative aspect-4/3 w-full max-w-sm overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-900">
                <Image
                  src={initialData.display_image}
                  alt={initialData.name}
                  fill
                  sizes="384px"
                  className="object-cover"
                />
              </div>
            )}
            <ImageUpload
              bucketName="collections"
              path={brandProfile?.id || ""}
              maxFiles={1}
              maxFileSize={5 * 1000 * 1000} // 5 MB
              onUploadSuccess={(imageNames) => setUploadedImageName(imageNames[0])}
            />
          </FormSection>
        </FormPage>
      </form>
    </Form>
  );
}
