"use client";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { articleSchema } from "@/lib/forms/schemas";
import { z } from "zod";
import { supabase } from "@/lib/supabase/client";
import Image from "next/image";

import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/Shad-UI/form";
import {
  ChipInput,
  FormPage,
  FormSection,
  PreviewCard,
  SubmitButton,
} from "@/components/Custom-UI/Dashboard/FormLayout";

import { Input } from "@/components/Shad-UI/input";
import { Textarea } from "@/components/Shad-UI/textarea";
import { toast } from "sonner";
import { ImageUpload } from "@/components/Custom-UI/Cards/ImageUpload";
import { useBrandProfile } from "@/components/Providers/UserProvider";
import { useState } from "react";
import { useTransitionRouter } from "next-view-transitions";
import { generateItemSlug, invalidateTable, newId } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { Article } from "@/types/system-types/Article";

type FormValues = z.input<typeof articleSchema>;
type FormOutput = z.output<typeof articleSchema>;

export function ArticleForm({ initialData }: { initialData?: Article }) {
  const isEditMode = !!initialData;
  const router = useTransitionRouter();
  const queryClient = useQueryClient();
  const brandProfile = useBrandProfile();
  const [uploadedImageName, setUploadedImageName] = useState<string | null>(
    null,
  );
  const [tags, setTags] = useState<string[]>(initialData?.tags ?? []);
  const form = useForm<FormValues, unknown, FormOutput>({
    resolver: zodResolver(articleSchema),
    defaultValues: initialData
      ? {
          author: initialData.author ?? "",
          author_bio: initialData.author_bio ?? "",
          content: initialData.content,
          description: initialData.description ?? "",
          reading_time_minutes: initialData.reading_time_minutes ?? 5,
          title: initialData.title,
        }
      : {
          author: "",
          author_bio: "",
          content: "",
          description: "",
          reading_time_minutes: 5,
          title: "",
        },
  });

  const onSubmit = async (data: FormOutput) => {
    if (!isEditMode && !uploadedImageName) {
      toast.info("Upload a cover photo for the article.");
      return;
    }

    try {
      const displayImageUrl = uploadedImageName
        ? supabase.storage
            .from(`news/${brandProfile?.id}`)
            .getPublicUrl(uploadedImageName).data.publicUrl
        : (initialData?.display_image ?? "");

      // New articles get their id here rather than from the DB default so
      // the slug can include it (slugs are unique across all brands).
      const articleId = initialData?.id ?? newId();

      const payload = {
        author: data.author,
        author_bio: data.author_bio,
        content: data.content,
        description: data.description,
        display_image: displayImageUrl,
        reading_time_minutes: data.reading_time_minutes,
        slug: generateItemSlug(data.title, articleId),
        tags: tags.length > 0 ? tags : null,
        title: data.title,
      };

      const { error } = isEditMode
        ? await supabase.from("news").update(payload).eq("id", initialData.id)
        : await supabase.from("news").insert([{ id: articleId, ...payload }]);

      if (error) {
        toast.error(
          isEditMode
            ? "Failed to update article."
            : "Failed to publish article.",
        );
        return;
      }

      invalidateTable(queryClient, "news");
      toast.success(
        isEditMode
          ? "Article saved."
          : "Article published.",
      );
      router.push("/brand-dashboard/articles");
    } catch {
      toast.error(
        isEditMode
          ? "Failed to update article. Please try again."
          : "Failed to publish article. Please try again.",
      );
    }
  };

  const [title, description, readingTime] = useWatch({
    control: form.control,
    name: ["title", "description", "reading_time_minutes"],
  });
  const previewImage = uploadedImageName
    ? supabase.storage.from(`news/${brandProfile?.id}`).getPublicUrl(uploadedImageName).data.publicUrl
    : initialData?.display_image;

  const busy = form.formState.isSubmitting;
  const submit = (
    <SubmitButton
      busy={busy}
      idle={isEditMode ? "Save changes" : "Publish article"}
      working={isEditMode ? "Saving" : "Publishing"}
    />
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormPage
          back={{ href: "/brand-dashboard/articles", label: "Articles" }}
          title={isEditMode ? "Edit article." : "New article."}
          aside={isEditMode ? initialData.title : "Tell shoppers your story."}
          saveBar={submit}
          side={
            <PreviewCard
              image={previewImage}
              imageAspect="aspect-video"
              eyebrow={readingTime ? `${readingTime} min read` : undefined}
              title={title ?? ""}
              placeholderTitle="Article title"
              lines={
                description ? (
                  <p className="line-clamp-3 text-sm text-neutral-500">{description}</p>
                ) : null
              }
              footer={submit}
            />
          }
        >
          <FormSection title="The story">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. How we dye a bolt of adire" {...field} disabled={busy} />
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
                    Summary <span className="font-normal text-neutral-500">(optional)</span>
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="One or two lines shown under the title in News."
                      className="min-h-20 xl:text-base"
                      {...field}
                      value={field.value ?? ""}
                      disabled={busy}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="content"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Article</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Write it here. Markdown works: ## for a heading, **bold**, - for a list."
                      className="min-h-80 font-mono text-sm leading-relaxed"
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
              name="reading_time_minutes"
              render={({ field }) => (
                <FormItem className="sm:max-w-48">
                  <FormLabel>Reading time (minutes)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={1}
                      step={1}
                      {...field}
                      value={field.value ?? 5}
                      onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                      disabled={busy}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </FormSection>

          <FormSection
            title="Cover photo"
            description={
              isEditMode
                ? "Upload a new one to replace it. Wide photos work best, up to 5 MB."
                : "Wide photos work best, up to 5 MB."
            }
          >
            {isEditMode && !uploadedImageName && initialData.display_image && (
              <div className="relative aspect-video w-full max-w-sm overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-900">
                <Image
                  src={initialData.display_image}
                  alt={initialData.title}
                  fill
                  sizes="384px"
                  className="object-cover"
                />
              </div>
            )}
            <ImageUpload
              bucketName="news"
              path={brandProfile?.id || ""}
              maxFiles={1}
              maxFileSize={5 * 1000 * 1000} // 5 MB
              onUploadSuccess={(imageNames) => setUploadedImageName(imageNames[0])}
            />
          </FormSection>

          <FormSection title="Byline" description="Who wrote it.">
            <FormField
              control={form.control}
              name="author"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Author</FormLabel>
                  <FormControl>
                    <Input placeholder="Name" {...field} disabled={busy} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="author_bio"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    About the author <span className="font-normal text-neutral-500">(optional)</span>
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="e.g. Founder and head dyer at the studio."
                      className="min-h-20"
                      {...field}
                      value={field.value ?? ""}
                      disabled={busy}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </FormSection>

          <FormSection title="Tags" description="Help shoppers find it, e.g. Adire, Behind the scenes.">
            <ChipInput
              label="Add a tag"
              value={tags}
              onChange={setTags}
              placeholder="Type a tag and press Enter"
              disabled={busy}
            />
          </FormSection>
        </FormPage>
      </form>
    </Form>
  );
}
