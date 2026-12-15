"use client";

import React from "react";
import {
  BookCopy,
  Clock,
  LayoutGrid,
  Newspaper,
  PartyPopper,
  Receipt,
  Settings,
  ShoppingBag,
  XCircle,
} from "lucide-react";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import UserAvatar from "@/components/Custom-UI/Avatar/UserAvatar";
import { useBrandProfile } from "@/components/Providers/UserProvider";
import {
  DashboardIdentity,
  DashboardNotice,
  DashboardShell,
  type DashboardNavItem,
} from "@/components/Custom-UI/Dashboard/DashboardShell";
import { getBrandOrderItems } from "@/lib/data/fetches";

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  const brandProfile = useBrandProfile();

  // Shared with the overview and orders pages (same query, one fetch): the
  // number of orders with something still to send, for the nav badge.
  const { data: lines } = useQuery(getBrandOrderItems(brandProfile?.id ?? ""), {
    enabled: !!brandProfile?.id,
  });
  const toSend = new Set(
    (lines ?? []).filter((line) => line.status === "pending").map((line) => line.order_id),
  ).size;

  const nav: DashboardNavItem[] = [
    { href: "/brand-dashboard", title: "Overview", icon: LayoutGrid, exact: true },
    { href: "/brand-dashboard/orders", title: "Orders", icon: Receipt, badge: toSend },
    { href: "/brand-dashboard/products", title: "Products", icon: ShoppingBag },
    { href: "/brand-dashboard/collections", title: "Collections", icon: BookCopy },
    { href: "/brand-dashboard/articles", title: "Articles", icon: Newspaper },
    { href: "/brand-dashboard/events", title: "Events", icon: PartyPopper },
    { href: "/brand-dashboard/settings", title: "Settings", icon: Settings },
  ];

  const identity = brandProfile ? (
    <DashboardIdentity
      avatar={
        <UserAvatar
          src={brandProfile.profile_picture}
          name={brandProfile.name}
          kind="brand"
          size={44}
          priority
        />
      }
      name={brandProfile.name}
      detail={brandProfile.email}
    />
  ) : (
    <div className="flex items-center gap-3">
      <div className="size-11 animate-pulse rounded-full bg-neutral-200 dark:bg-neutral-800" />
      <div className="space-y-2">
        <div className="h-4 w-28 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
        <div className="h-3 w-36 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
      </div>
    </div>
  );

  const banner =
    brandProfile?.status === "pending" ? (
      <DashboardNotice tone="warn" icon={Clock} title="Your application is under review">
        Set up your products, collections, events and articles now. Customers see them as soon as
        Drape approves your brand, and we&apos;ll let you know when that happens.
      </DashboardNotice>
    ) : brandProfile?.status === "rejected" ? (
      <DashboardNotice tone="bad" icon={XCircle} title="Your application wasn't approved">
        Your brand and its listings are hidden from customers. Contact support if you have
        questions about the decision.
      </DashboardNotice>
    ) : null;

  return (
    <DashboardShell
      identity={identity}
      nav={nav}
      banner={banner}
    >
      {children}
    </DashboardShell>
  );
};

export default DashboardLayout;
