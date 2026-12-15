"use client";

import type { LucideIcon } from "lucide-react";
import { LogOut } from "lucide-react";
import { usePathname } from "next/navigation";
import { Link } from "next-view-transitions";
import { supabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export type DashboardNavItem = {
  href: string;
  title: string;
  icon: LucideIcon;
  /** A count beside the link, e.g. orders waiting. Hidden at 0. */
  badge?: number;
  /** Only active on this exact path (for the overview at the root). */
  exact?: boolean;
};

async function signOut() {
  // Only this device. signOut() with no scope ends every session the
  // account has, on every browser and phone.
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) console.error("Error signing out:", error.message);
  else window.location.reload();
}

/**
 * The frame around every admin and brand dashboard page: a sticky sidebar
 * with who's signed in, the sections and sign-out on large screens, and the
 * same sections as a scrolling row of pills above the page on smaller ones.
 * Sits under the site's fixed 4rem navbar.
 */
export function DashboardShell({
  identity,
  nav,
  footer,
  banner,
  children,
}: {
  identity: React.ReactNode;
  nav: DashboardNavItem[];
  /** Extra links above sign-out, e.g. "View storefront". */
  footer?: React.ReactNode;
  /** A notice over every page, e.g. "Your application is under review". */
  banner?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isActive = (item: DashboardNavItem) =>
    item.exact
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(`${item.href}/`);

  return (
    <div className="min-h-dvh pt-16 lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] flex-col border-r px-4 py-6 lg:flex">
        <div className="px-2">{identity}</div>

        <nav aria-label="Dashboard" className="mt-8 flex flex-col gap-1">
          {nav.map((item) => {
            const on = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-full px-4 py-2.5 text-[15px] font-medium transition-colors duration-150",
                  on
                    ? "bg-black text-white dark:bg-white dark:text-black"
                    : "text-neutral-600 hover:bg-neutral-200/70 hover:text-current dark:text-neutral-400 dark:hover:bg-neutral-900",
                )}
              >
                <item.icon className="size-[18px] shrink-0" />
                <span className="flex-1">{item.title}</span>
                {item.badge ? (
                  <span
                    className={cn(
                      "min-w-6 rounded-full px-1.5 text-center text-xs leading-5 font-semibold tabular-nums",
                      on
                        ? "bg-white/20 dark:bg-black/15"
                        : "bg-amber-500 text-black",
                    )}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto flex flex-col gap-1 border-t pt-4">
          {footer}
          <button
            type="button"
            onClick={signOut}
            className="flex items-center gap-3 rounded-full px-4 py-2.5 text-[15px] font-medium text-neutral-600 transition-colors duration-150 hover:bg-neutral-200/70 hover:text-current dark:text-neutral-400 dark:hover:bg-neutral-900"
          >
            <LogOut className="size-[18px]" />
            Sign out
          </button>
        </div>
      </aside>

      <div className="min-w-0">
        <div className="space-y-4 px-4 pt-5 md:px-6 lg:hidden">
          <div className="flex items-start justify-between gap-3">
            {identity}
            <button
              type="button"
              onClick={signOut}
              aria-label="Sign out"
              className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-full border transition-colors hover:bg-neutral-200/70 dark:hover:bg-neutral-900"
            >
              <LogOut className="size-4" />
            </button>
          </div>
          <nav
            aria-label="Dashboard"
            className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:-mx-6 md:px-6"
          >
            {nav.map((item) => {
              const on = isActive(item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors duration-150",
                    on
                      ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
                      : "text-neutral-600 hover:border-neutral-400 dark:text-neutral-400",
                  )}
                >
                  <item.icon className="size-4" />
                  {item.title}
                  {item.badge ? (
                    <span className="rounded-full bg-amber-500 px-1.5 text-xs leading-5 font-semibold text-black tabular-nums">
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        {banner ? <div className="px-4 pt-5 md:px-6 lg:px-10 lg:pt-8">{banner}</div> : null}

        <main className="mx-auto w-full max-w-[88rem] px-4 py-6 md:px-6 lg:px-10 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

/**
 * Who's signed in, at the top of the sidebar. `action` (e.g. an "Edit
 * profile" button) runs the full width underneath the picture, name and
 * detail.
 */
export function DashboardIdentity({
  avatar,
  name,
  detail,
  action,
}: {
  avatar: React.ReactNode;
  name: React.ReactNode;
  detail?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="w-full min-w-0 flex-1 space-y-3">
      <div className="flex min-w-0 items-center gap-3">
        {avatar}
        <div className="min-w-0">
          <p className="truncate font-semibold tracking-tight">{name}</p>
          {detail ? <p className="truncate text-sm text-neutral-500">{detail}</p> : null}
        </div>
      </div>
      {action}
    </div>
  );
}

/** A notice across the top of every dashboard page. */
export function DashboardNotice({
  tone,
  icon: Icon,
  title,
  children,
}: {
  tone: "warn" | "bad";
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-2xl border p-4",
        tone === "warn"
          ? "border-amber-500/50 bg-amber-500/10"
          : "border-red-500/40 bg-red-500/10",
      )}
    >
      <Icon
        className={cn(
          "mt-0.5 size-5 shrink-0",
          tone === "warn" ? "text-amber-600 dark:text-amber-400" : "text-red-600 dark:text-red-400",
        )}
      />
      <div className="space-y-0.5">
        <p className="font-semibold">{title}</p>
        <div className="text-sm text-neutral-600 dark:text-neutral-300">{children}</div>
      </div>
    </div>
  );
}
