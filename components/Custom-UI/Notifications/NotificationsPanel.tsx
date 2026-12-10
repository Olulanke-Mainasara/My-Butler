"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "next-view-transitions";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bell,
  ChevronRight,
  PackageX,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Truck,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import type { Notification } from "@/types/system-types/Notification";
import { useBrandProfile } from "@/components/Providers/UserProvider";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { cn, invalidateTable } from "@/lib/utils";
import { NotificationsPlaceholder } from "../Placeholders/NotificationsPlaceholder";

const ICONS: Record<string, LucideIcon> = {
  welcome: Sparkles,
  new_order: ShoppingBag,
  order_paid: ShoppingBag,
  item_shipped: Truck,
  item_cancelled: XCircle,
  item_sold_out: PackageX,
  refund_sent: RotateCcw,
  brand_status: BadgeCheck,
};

/** "3 min ago", "Yesterday", "12 Dec": short enough for a list row. */
function timeAgo(iso: string | null) {
  if (!iso) return "";
  const then = new Date(iso);
  const seconds = (then.getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto", style: "short" });
  const steps: [number, Intl.RelativeTimeFormatUnit][] = [
    [60, "second"],
    [60, "minute"],
    [24, "hour"],
    [7, "day"],
  ];
  let value = seconds;
  for (const [size, unit] of steps) {
    if (Math.abs(value) < size) return rtf.format(Math.round(value), unit);
    value /= size;
  }
  return then.toLocaleDateString("en-NG", { day: "numeric", month: "short" });
}

/** Where a notification's "next step" button goes, by type and account. */
function nextStep(type: string, isBrand: boolean): { label: string; href: string } | null {
  switch (type) {
    case "new_order":
      return { label: "Open your orders", href: "/brand-dashboard/orders" };
    case "brand_status":
      return { label: "Go to your dashboard", href: "/brand-dashboard" };
    case "order_paid":
    case "item_shipped":
    case "item_cancelled":
    case "item_sold_out":
    case "refund_sent":
      return isBrand
        ? { label: "Open your orders", href: "/brand-dashboard/orders" }
        : { label: "View your orders", href: "/profile/orders" };
    case "welcome":
      return { label: "Start exploring", href: "/shop" };
    default:
      return null;
  }
}

function Row({ item, onOpen }: { item: Notification; onOpen: () => void }) {
  const Icon = ICONS[item.type] ?? Bell;
  const unread = item.is_read === false;
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="group flex w-full items-start gap-3 rounded-xl px-3 py-3.5 text-left transition-colors duration-150 hover:bg-neutral-100 dark:hover:bg-neutral-900"
      >
        <span className="relative mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full border">
          <Icon className="size-4" />
          {unread && (
            <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-brandLight ring-2 ring-white dark:bg-brandDark dark:ring-neutral-950" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className={cn("truncate", unread ? "font-semibold" : "font-medium")}>
              {item.title}
            </span>
            <span className="shrink-0 text-xs text-neutral-500">{timeAgo(item.created_at)}</span>
          </span>
          <span className="mt-0.5 line-clamp-1 text-sm text-neutral-500">{item.message}</span>
        </span>
        <ChevronRight className="mt-2 size-4 shrink-0 text-neutral-400 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
      </button>
    </li>
  );
}

function Detail({
  item,
  onBack,
  onNavigate,
}: {
  item: Notification;
  onBack: () => void;
  onNavigate?: () => void;
}) {
  const brandProfile = useBrandProfile();
  const Icon = ICONS[item.type] ?? Bell;
  const step = nextStep(item.type, !!brandProfile);
  const when = item.created_at
    ? new Date(item.created_at).toLocaleString("en-NG", {
        weekday: "long",
        day: "numeric",
        month: "long",
        hour: "numeric",
        minute: "2-digit",
      })
    : null;

  return (
    <div className="flex h-full flex-col">
      <button
        type="button"
        onClick={onBack}
        className="group mb-6 flex w-fit items-center gap-1.5 text-sm text-neutral-500 transition-colors hover:text-current"
      >
        <ArrowLeft className="size-4 transition-transform duration-200 ease-out group-hover:-translate-x-0.5" />
        All notifications
      </button>

      <span className="flex size-12 items-center justify-center rounded-full border">
        <Icon className="size-5" />
      </span>
      <h3 className="mt-5 text-3xl font-semibold leading-tight tracking-tight">{item.title}</h3>
      {when && <p className="mt-2 text-sm text-neutral-500">{when}</p>}
      <p className="mt-6 whitespace-pre-line text-lg leading-relaxed">{item.message}</p>

      {step && (
        <Link
          href={step.href}
          onClick={onNavigate}
          className="group mt-8 inline-flex h-11 w-fit items-center gap-1.5 rounded-full bg-black px-5 text-sm font-medium text-white transition-transform active:scale-95 dark:bg-white dark:text-black"
        >
          {step.label}
          <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

/**
 * The list of notifications and one notification's detail, side by side on
 * a track. Opening one slides the track left to its detail; Back slides it
 * home, and the list keeps its scroll position. Used by the notifications
 * dialog, its mobile drawer and the notifications page.
 */
export default function NotificationsPanel({
  notifications,
  className,
  onNavigate,
}: {
  notifications: Notification[] | null | undefined;
  /** Sets the panel's height; the panes scroll inside it. */
  className?: string;
  /** Called when a detail link is followed, e.g. to close the dialog. */
  onNavigate?: () => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  // The last opened notification stays rendered while the track slides
  // back, so the detail doesn't blank out mid-slide.
  const [shownId, setShownId] = useState<string | null>(null);
  const shown = notifications?.find((n) => n.id === shownId) ?? null;

  // Opening an unread notification marks it read. Owners may update only
  // is_read on their own rows (migration 20261210120000). If it fails the
  // dot simply stays, so there's nothing to tell the reader.
  const queryClient = useQueryClient();
  const markRead = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => invalidateTable(queryClient, "notifications"),
  });

  if (!notifications || notifications.length === 0) {
    return <NotificationsPlaceholder />;
  }

  const open = (item: Notification) => {
    setShownId(item.id);
    setOpenId(item.id);
    if (item.is_read === false) markRead.mutate(item.id);
  };

  return (
    <div className={cn("relative overflow-hidden", className)}>
      <motion.div
        className="flex h-full w-[200%]"
        animate={{ x: openId ? "-50%" : "0%" }}
        transition={{ type: "spring", duration: 0.45, bounce: 0.1 }}
      >
        <div
          aria-hidden={!!openId}
          inert={!!openId}
          className={cn(
            "h-full w-1/2 overflow-y-auto pr-1 transition-opacity duration-300",
            openId && "opacity-40",
          )}
        >
          <ul className="space-y-0.5">
            {notifications.map((item) => (
              <Row key={item.id} item={item} onOpen={() => open(item)} />
            ))}
          </ul>
        </div>
        <div
          aria-hidden={!openId}
          inert={!openId}
          className="h-full w-1/2 overflow-y-auto px-1 pb-4"
        >
          {shown && (
            <Detail item={shown} onBack={() => setOpenId(null)} onNavigate={onNavigate} />
          )}
        </div>
      </motion.div>
    </div>
  );
}
