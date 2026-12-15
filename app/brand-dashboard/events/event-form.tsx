"use client";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { eventSchema } from "@/lib/forms/schemas";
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
  ToggleRow,
} from "@/components/Custom-UI/Dashboard/FormLayout";

import { Input } from "@/components/Shad-UI/input";
import { Textarea } from "@/components/Shad-UI/textarea";
import { Checkbox } from "@/components/Shad-UI/checkbox";
import { toast } from "sonner";
import { ImageUpload } from "@/components/Custom-UI/Cards/ImageUpload";
import { useBrandProfile } from "@/components/Providers/UserProvider";
import { useState } from "react";
import { useTransitionRouter } from "next-view-transitions";
import { generateItemSlug, invalidateTable, newId } from "@/lib/utils";
import { Globe, MapPin } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Event } from "@/types/system-types/Event";

type FormValues = z.input<typeof eventSchema>;
type FormOutput = z.output<typeof eventSchema>;

// "2024-01-01T10:00:00+00:00" -> "2024-01-01T10:00", what a
// datetime-local input needs.
function toDatetimeLocal(isoDate: string | null): string {
  return isoDate ? isoDate.slice(0, 16) : "";
}

export function EventForm({ initialData }: { initialData?: Event }) {
  const isEditMode = !!initialData;
  const router = useTransitionRouter();
  const queryClient = useQueryClient();
  const brandProfile = useBrandProfile();
  const [uploadedImageName, setUploadedImageName] = useState<string | null>(
    null,
  );
  const [expectations, setExpectations] = useState<string[]>(
    initialData?.what_to_expect ?? [],
  );
  const form = useForm<FormValues, unknown, FormOutput>({
    resolver: zodResolver(eventSchema),
    defaultValues: initialData
      ? {
          admission_price: initialData.admission_price ?? 0,
          capacity: initialData.capacity ?? 100,
          description: initialData.description ?? "",
          duration_hours: initialData.duration_hours ?? 8,
          end_date: toDatetimeLocal(initialData.end_date),
          exhibitor_count: initialData.exhibitor_count ?? 0,
          featured_speakers_description:
            initialData.featured_speakers_description ?? "",
          is_virtual: initialData.is_virtual ?? false,
          location: initialData.location ?? "",
          parking_available: initialData.parking_available ?? false,
          registration_basis:
            initialData.registration_basis ?? "First come, first served basis",
          start_date: toDatetimeLocal(initialData.start_date),
          tickets_url: initialData.tickets_url ?? "",
          title: initialData.title,
        }
      : {
          admission_price: 0,
          capacity: 100,
          description: "",
          duration_hours: 8,
          end_date: "",
          exhibitor_count: 0,
          featured_speakers_description: "",
          is_virtual: false,
          location: "",
          parking_available: false,
          registration_basis: "First come, first served basis",
          start_date: "",
          tickets_url: "",
          title: "",
        },
  });

  const onSubmit = async (data: FormOutput) => {
    if (!isEditMode && !uploadedImageName) {
      toast.info("Upload a cover photo for the event.");
      return;
    }

    try {
      const displayImageUrl = uploadedImageName
        ? supabase.storage
            .from(`events/${brandProfile?.id}`)
            .getPublicUrl(uploadedImageName).data.publicUrl
        : (initialData?.display_image ?? "");

      // New events get their id here rather than from the DB default so the
      // slug can include it (slugs are unique across all brands).
      const eventId = initialData?.id ?? newId();

      const payload = {
        admission_price: data.admission_price,
        capacity: data.capacity,
        description: data.description,
        display_image: displayImageUrl,
        duration_hours: data.duration_hours,
        end_date: data.end_date,
        exhibitor_count: data.exhibitor_count,
        featured_speakers_description: data.featured_speakers_description,
        is_virtual: data.is_virtual,
        location: data.location,
        parking_available: data.parking_available,
        registration_basis: data.registration_basis,
        slug: generateItemSlug(data.title, eventId),
        start_date: data.start_date,
        tickets_url: data.tickets_url,
        title: data.title,
        what_to_expect: expectations,
      };

      const { error } = isEditMode
        ? await supabase.from("events").update(payload).eq("id", initialData.id)
        : await supabase.from("events").insert([{ id: eventId, ...payload }]);

      if (error) {
        toast.error(
          isEditMode ? "Failed to update event." : "Failed to post event.",
        );
        return;
      }

      invalidateTable(queryClient, "events");
      toast.success(
        isEditMode
          ? "Event saved."
          : "Event posted.",
      );
      router.push("/brand-dashboard/events");
    } catch {
      toast.error(
        isEditMode
          ? "Failed to update event. Please try again."
          : "Failed to post event. Please try again.",
      );
    }
  };

  const [title, startDate, location, isVirtual, price] = useWatch({
    control: form.control,
    name: ["title", "start_date", "location", "is_virtual", "admission_price"],
  });
  const previewImage = uploadedImageName
    ? supabase.storage.from(`events/${brandProfile?.id}`).getPublicUrl(uploadedImageName).data.publicUrl
    : initialData?.display_image;
  const when = startDate
    ? new Date(startDate).toLocaleString("en-NG", {
        weekday: "short",
        day: "numeric",
        month: "long",
        hour: "numeric",
        minute: "2-digit",
      })
    : "Date to be set";

  const busy = form.formState.isSubmitting;
  const submit = (
    <SubmitButton
      busy={busy}
      idle={isEditMode ? "Save changes" : "Post event"}
      working={isEditMode ? "Saving" : "Posting"}
    />
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormPage
          back={{ href: "/brand-dashboard/events", label: "Events" }}
          title={isEditMode ? "Edit event." : "New event."}
          aside={isEditMode ? initialData.title : "A pop-up, a launch, a fitting."}
          saveBar={submit}
          side={
            <PreviewCard
              image={previewImage}
              imageAspect="aspect-video"
              eyebrow={when}
              title={title ?? ""}
              placeholderTitle="Event title"
              lines={
                <div className="space-y-1 text-sm text-neutral-500">
                  <p className="flex items-center gap-1.5">
                    {isVirtual ? <Globe className="size-3.5" /> : <MapPin className="size-3.5" />}
                    {isVirtual ? "Online" : location || "Venue to be announced"}
                  </p>
                  <p>{price ? `₦${Number(price).toLocaleString("en-NG")} entry` : "Free entry"}</p>
                </div>
              }
              footer={submit}
            />
          }
        >
          <FormSection title="The basics">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Harmattan trunk show" {...field} disabled={busy} />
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
                      placeholder="What's happening, who it's for, why they should come."
                      className="min-h-32 xl:text-base"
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

          <FormSection title="When">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="start_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Starts</FormLabel>
                    <FormControl>
                      <Input type="datetime-local" {...field} disabled={busy} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="end_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Ends <span className="font-normal text-neutral-500">(optional)</span>
                    </FormLabel>
                    <FormControl>
                      <Input type="datetime-local" {...field} value={field.value ?? ""} disabled={busy} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="sm:max-w-[calc(50%-0.5rem)]">
              <FormField
                control={form.control}
                name="duration_hours"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Length (hours)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        step={1}
                        {...field}
                        value={field.value ?? 8}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 8)}
                        disabled={busy}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </FormSection>

          <FormSection title="Where">
            <FormField
              control={form.control}
              name="is_virtual"
              render={({ field }) => (
                <FormItem>
                  <ToggleRow
                    title="It's online"
                    description="Shoppers join from anywhere. Put the joining link in the tickets link below."
                    control={
                      <FormControl>
                        <Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={busy} />
                      </FormControl>
                    }
                  />
                </FormItem>
              )}
            />

            {!isVirtual && (
              <>
                <FormField
                  control={form.control}
                  name="location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Venue</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g. 12 Admiralty Way, Lekki, Lagos"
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
                  name="parking_available"
                  render={({ field }) => (
                    <FormItem>
                      <ToggleRow
                        title="Parking on site"
                        control={
                          <FormControl>
                            <Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={busy} />
                          </FormControl>
                        }
                      />
                    </FormItem>
                  )}
                />
              </>
            )}
          </FormSection>

          <FormSection title="Getting in">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="admission_price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Entry (₦, 0 for free)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        step={0.01}
                        {...field}
                        value={field.value ?? 0}
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        disabled={busy}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="capacity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Places</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        step={1}
                        {...field}
                        value={field.value ?? 100}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 100)}
                        disabled={busy}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="registration_basis"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>How places are given</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="First come, first served"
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
              name="tickets_url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Tickets or sign-up link <span className="font-normal text-neutral-500">(optional)</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="url"
                      placeholder="https://"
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

          <FormSection title="The programme" description="All optional. It fills out the event's page.">
            <FormItem>
              <FormLabel>What to expect</FormLabel>
              <ChipInput
                label="Add something to expect"
                value={expectations}
                onChange={setExpectations}
                placeholder="e.g. Live adire demonstration"
                disabled={busy}
              />
            </FormItem>

            <FormField
              control={form.control}
              name="featured_speakers_description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Speakers and guests</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Who's speaking, showing or performing."
                      className="min-h-24"
                      {...field}
                      value={field.value ?? ""}
                      disabled={busy}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="sm:max-w-[calc(50%-0.5rem)]">
              <FormField
                control={form.control}
                name="exhibitor_count"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Exhibiting brands</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        step={1}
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
              bucketName="events"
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
