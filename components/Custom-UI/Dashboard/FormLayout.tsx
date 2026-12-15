"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowLeft, Plus, X } from "lucide-react";
import { Link } from "next-view-transitions";
import { Button } from "@/components/Shad-UI/button";
import { Input } from "@/components/Shad-UI/input";
import { Icons } from "@/components/Custom-UI/icons";
import ProductImageFallback from "@/components/Custom-UI/Placeholders/ProductImageFallback";
import { PageHeader } from "@/components/Custom-UI/Dashboard/kit";
import { cn } from "@/lib/utils";

/**
 * The page an add or edit form sits on: a way back, the title, the form's
 * sections in the main column, and a sticky side column with a live preview
 * and the save button. Render it inside the <form> so the side column's
 * button submits it. Phones get the save button in a bar along the bottom.
 */
export function FormPage({
  back,
  title,
  aside,
  description,
  side,
  saveBar,
  children,
}: {
  back: { href: string; label: string };
  title: string;
  aside?: React.ReactNode;
  description?: React.ReactNode;
  side: React.ReactNode;
  /** The submit button again, for the phone bar. */
  saveBar: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-6 pb-24 lg:pb-0">
      <Link
        href={back.href}
        className="group inline-flex items-center gap-1.5 text-sm font-medium text-neutral-500 transition-colors hover:text-current"
      >
        <ArrowLeft className="size-4 transition-transform duration-200 ease-out group-hover:-translate-x-0.5" />
        {back.label}
      </Link>
      <PageHeader title={title} aside={aside} description={description} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="min-w-0 space-y-4">{children}</div>
        <aside className="space-y-4 lg:sticky lg:top-24">{side}</aside>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-lightBackground px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden dark:bg-darkBackground">
        {saveBar}
      </div>
    </div>
  );
}

/** One titled group of fields. */
export function FormSection({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl border bg-lightSurface p-5 md:p-6 dark:bg-darkSurface", className)}>
      <div className="mb-5 space-y-1">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        {description ? <p className="text-sm text-neutral-500">{description}</p> : null}
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

/** The form's submit button, with its busy state. */
export function SubmitButton({
  busy,
  idle,
  working,
  className,
}: {
  busy: boolean;
  idle: string;
  working: string;
  className?: string;
}) {
  return (
    <Button type="submit" disabled={busy} className={cn("h-11 w-full rounded-full text-base", className)}>
      {busy ? (
        <>
          <Icons.spinner className="animate-spin" />
          {working}
        </>
      ) : (
        idle
      )}
    </Button>
  );
}

/**
 * How the item will look to shoppers, updated as the brand types: a photo,
 * the name and a line or two under it. Ends with the save button.
 */
export function PreviewCard({
  image,
  imageAspect = "aspect-4/5",
  eyebrow,
  title,
  lines,
  footer,
  placeholderTitle,
}: {
  image?: string | null;
  imageAspect?: string;
  eyebrow?: React.ReactNode;
  title: string;
  lines?: React.ReactNode;
  footer: React.ReactNode;
  placeholderTitle: string;
}) {
  return (
    <div className="rounded-2xl border bg-lightSurface p-4 dark:bg-darkSurface">
      <p className="mb-3 text-sm font-medium text-neutral-500">Preview</p>
      <div className={cn("relative overflow-hidden rounded-xl bg-neutral-200 dark:bg-neutral-900", imageAspect)}>
        {image ? (
          <Image src={image} alt="" fill sizes="368px" className="object-cover" />
        ) : (
          <ProductImageFallback name={title || placeholderTitle} />
        )}
      </div>
      <div className="mt-3 space-y-1">
        {eyebrow ? <p className="text-sm text-neutral-500">{eyebrow}</p> : null}
        <p className={cn("text-lg leading-snug font-semibold tracking-tight", !title && "text-neutral-400")}>
          {title || placeholderTitle}
        </p>
        {lines}
      </div>
      <div className="mt-5 hidden lg:block">{footer}</div>
    </div>
  );
}

/** A thin border-box for a yes/no setting with its explanation. */
export function ToggleRow({
  control,
  title,
  description,
}: {
  control: React.ReactNode;
  title: string;
  description?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors hover:border-neutral-400 dark:hover:border-neutral-600">
      <span className="pt-0.5">{control}</span>
      <span className="space-y-0.5">
        <span className="block font-medium">{title}</span>
        {description ? <span className="block text-sm text-neutral-500">{description}</span> : null}
      </span>
    </label>
  );
}

/** Stands in for an edit form while its item loads. */
export function FormSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-4 w-24 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
      <div className="h-12 w-72 max-w-full animate-pulse rounded-lg bg-neutral-200 dark:bg-neutral-800" />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-56 animate-pulse rounded-2xl bg-neutral-200/70 dark:bg-neutral-900" />
          ))}
        </div>
        <div className="hidden h-[28rem] animate-pulse rounded-2xl bg-neutral-200/70 lg:block dark:bg-neutral-900" />
      </div>
    </div>
  );
}

/**
 * A list of short entries typed one at a time: Enter or "Add" adds one, the
 * × on a chip removes it. Duplicates and blanks are ignored.
 */
export function ChipInput({
  value,
  onChange,
  placeholder,
  disabled,
  label,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
  disabled?: boolean;
  /** Names the text box for screen readers. */
  label: string;
}) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const entry = draft.trim();
    if (entry && !value.includes(entry)) onChange([...value, entry]);
    setDraft("");
  };
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Input
          value={draft}
          aria-label={label}
          placeholder={placeholder}
          disabled={disabled}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        <Button type="button" variant="outline" className="rounded-full" onClick={add} disabled={disabled || !draft.trim()}>
          <Plus /> Add
        </Button>
      </div>
      {value.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {value.map((entry) => (
            <li
              key={entry}
              className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 py-1 pr-1.5 pl-3 text-sm dark:bg-neutral-900"
            >
              {entry}
              <button
                type="button"
                onClick={() => onChange(value.filter((v) => v !== entry))}
                disabled={disabled}
                className="grid size-5 place-items-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-200 hover:text-current dark:hover:bg-neutral-800"
                aria-label={`Remove ${entry}`}
              >
                <X className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
