"use client";

import type { LucideIcon } from "lucide-react";
import { ArrowRight, ArrowDownRight, ArrowUpRight, Search } from "lucide-react";
import { Link } from "next-view-transitions";
import { Input } from "@/components/Shad-UI/input";
import { cn } from "@/lib/utils";

// The building blocks every admin and brand dashboard page is made of. They
// keep to Drape's look: flat black and white, hairline edges, rounded-2xl
// panels, rounded-full controls, and Geist set tight and heavy.

/** ₦ amounts. `compact` gives ₦1.2M for tiles; the full form is for tables. */
export function naira(amount: number, { compact = false } = {}) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: compact ? 1 : 0,
  }).format(amount);
}

export const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short" });

export const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" });

/** "#3F2A91C0", how orders are referred to everywhere on Drape. */
export const orderRef = (id: string) => `#${id.slice(0, 8).toUpperCase()}`;

/**
 * A page's title. `aside` continues the title in grey, so a heading can say
 * what the page is and what's going on in one line: "Orders. 3 to send."
 */
export function PageHeader({
  title,
  aside,
  description,
  actions,
  className,
}: {
  title: string;
  aside?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "flex flex-col gap-5 md:flex-row md:items-end md:justify-between",
        className,
      )}
    >
      <div className="max-w-3xl space-y-2">
        <h1 className="text-4xl leading-[1.05] font-semibold tracking-tight text-balance md:text-5xl">
          {title}
          {aside ? (
            <span className="text-neutral-400 dark:text-neutral-500"> {aside}</span>
          ) : null}
        </h1>
        {description ? <p className="text-neutral-500 md:text-lg">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}

/** A raised panel with an optional title row. */
export function Panel({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={cn(
        "flex flex-col rounded-2xl border bg-lightSurface dark:bg-darkSurface",
        className,
      )}
    >
      {title || action ? (
        <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-3">
          <div className="space-y-0.5">
            {title ? <h2 className="text-lg font-semibold tracking-tight">{title}</h2> : null}
            {description ? <p className="text-sm text-neutral-500">{description}</p> : null}
          </div>
          {action}
        </div>
      ) : null}
      <div className={cn("min-h-0 flex-1 px-5 pb-5", !(title || action) && "pt-5", bodyClassName)}>
        {children}
      </div>
    </section>
  );
}

/** "View all →" in a panel's title row. */
export function PanelLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="group inline-flex shrink-0 items-center gap-1 text-sm font-medium text-neutral-500 transition-colors hover:text-current"
    >
      {children}
      <ArrowRight className="size-3.5 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
    </Link>
  );
}

/**
 * One figure: a label, the number, and a line of context. `delta` is a
 * signed change against a named period; whether up is good decides its
 * colour, and an arrow says the direction so colour never works alone.
 */
export function StatTile({
  label,
  value,
  hint,
  delta,
  href,
  attention = false,
  loading = false,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  delta?: { value: number; period: string; upIsGood?: boolean } | null;
  href?: string;
  /** Draws the eye: something here is waiting on the reader. */
  attention?: boolean;
  loading?: boolean;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-neutral-500">{label}</p>
        {attention ? (
          <span className="flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
            <span className="size-1.5 rounded-full bg-amber-500" />
            Needs you
          </span>
        ) : href ? (
          <ArrowUpRight className="size-4 text-neutral-400 transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        ) : null}
      </div>
      {loading ? (
        <div className="mt-3 h-10 w-28 animate-pulse rounded-md bg-neutral-200 dark:bg-neutral-800" />
      ) : (
        <p className="mt-2 text-4xl font-semibold tracking-tight">{value}</p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-neutral-500">
        {delta && !loading ? <Delta {...delta} /> : null}
        {hint}
      </div>
    </>
  );

  const frame = cn(
    "group block rounded-2xl border bg-lightSurface p-5 dark:bg-darkSurface",
    attention && "border-amber-500/60 dark:border-amber-400/50",
    href && "transition-colors duration-200 hover:border-neutral-400 dark:hover:border-neutral-600",
  );

  return href ? (
    <Link href={href} className={frame}>
      {body}
    </Link>
  ) : (
    <div className={frame}>{body}</div>
  );
}

function Delta({ value, period, upIsGood = true }: { value: number; period: string; upIsGood?: boolean }) {
  if (!Number.isFinite(value)) return null;
  const flat = Math.abs(value) < 0.5;
  const good = flat ? null : value > 0 === upIsGood;
  const Icon = value >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 font-medium",
        good === true && "text-emerald-700 dark:text-emerald-400",
        good === false && "text-red-700 dark:text-red-400",
      )}
    >
      {!flat && <Icon className="size-3.5" />}
      {flat ? "No change" : `${Math.abs(Math.round(value))}%`}
      <span className="font-normal text-neutral-500"> vs {period}</span>
    </span>
  );
}

/** Percentage change from `before` to `now`, or null when there's no base. */
export function percentChange(now: number, before: number): number | null {
  if (before === 0) return null;
  return ((now - before) / before) * 100;
}

type Tone = "neutral" | "good" | "warn" | "bad" | "info";

const TONE_DOT: Record<Tone, string> = {
  neutral: "bg-neutral-400",
  good: "bg-emerald-500",
  warn: "bg-amber-500",
  bad: "bg-red-500",
  info: "bg-brandLight dark:bg-brandDark",
};

/** A short state label with a coloured dot: the word carries it, the dot helps. */
export function Pill({
  tone = "neutral",
  children,
  className,
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", TONE_DOT[tone])} />
      {children}
    </span>
  );
}

/** Nothing here yet, with what to do about it. */
export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-4 rounded-2xl border border-dashed px-6 py-14 text-center",
        className,
      )}
    >
      <Icon className="size-9 text-neutral-400" />
      <div className="space-y-1">
        <p className="text-xl font-semibold tracking-tight">{title}</p>
        {children ? <div className="mx-auto max-w-sm text-neutral-500">{children}</div> : null}
      </div>
      {action}
    </div>
  );
}

/** A search box for a list page's toolbar. */
export function SearchField({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
}) {
  return (
    <div className={cn("relative w-full md:max-w-xs", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-neutral-500" />
      <Input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-10 rounded-full bg-lightSurface pl-10 dark:bg-darkSurface"
      />
    </div>
  );
}

/** Pill tabs with counts, for switching a list between states. */
export function SegmentedTabs<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; count?: number }[];
  label: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:px-0"
    >
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors duration-150",
              on
                ? "bg-black text-white dark:bg-white dark:text-black"
                : "text-neutral-600 hover:bg-neutral-200/70 dark:text-neutral-400 dark:hover:bg-neutral-900",
            )}
          >
            {option.label}
            {option.count !== undefined ? (
              <span
                className={cn(
                  "rounded-full px-1.5 text-xs tabular-nums",
                  on ? "bg-white/20 dark:bg-black/15" : "bg-neutral-200 dark:bg-neutral-800",
                )}
              >
                {option.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/** Grey blocks standing in for rows while a list loads. */
export function RowsSkeleton({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-16 animate-pulse rounded-xl bg-neutral-200/70 dark:bg-neutral-900" />
      ))}
    </div>
  );
}

/**
 * The days of a window, oldest first, with a total for each: what the
 * earnings and sales charts plot. Rows outside the window are ignored.
 */
export function dailyTotals<T>(
  rows: T[],
  getDate: (row: T) => string,
  getValue: (row: T) => number,
  days = 30,
  now = Date.now(),
): { day: string; total: number }[] {
  const DAY = 24 * 60 * 60 * 1000;
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const start = today.getTime() - (days - 1) * DAY;
  const totals = Array.from({ length: days }, (_, i) => ({
    day: new Date(start + i * DAY).toISOString(),
    total: 0,
  }));
  for (const row of rows) {
    const t = new Date(getDate(row));
    t.setHours(0, 0, 0, 0);
    const index = Math.round((t.getTime() - start) / DAY);
    if (index >= 0 && index < days) totals[index].total += getValue(row);
  }
  return totals;
}

/** Whether an ISO time falls in the last `days` days, or the `days` before that. */
export function inWindow(iso: string, days: number, which: "current" | "previous", now = Date.now()) {
  const DAY = 24 * 60 * 60 * 1000;
  const t = new Date(iso).getTime();
  return which === "current"
    ? t > now - days * DAY
    : t <= now - days * DAY && t > now - 2 * days * DAY;
}
