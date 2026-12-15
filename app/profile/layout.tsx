"use client";

import React from "react";
import {
  BookCopy,
  ImageIcon,
  Newspaper,
  Package,
  PartyPopper,
  Pencil,
  Settings,
  ShoppingBag,
} from "lucide-react";
import UserAvatar from "@/components/Custom-UI/Avatar/UserAvatar";
import { useCustomerProfile } from "@/components/Providers/UserProvider";
import { Button } from "@/components/Shad-UI/button";
import { EditProfileDialog } from "@/components/Custom-UI/Account/EditProfileDialog";
import {
  DashboardIdentity,
  DashboardShell,
  type DashboardNavItem,
} from "@/components/Custom-UI/Dashboard/DashboardShell";

const nav: DashboardNavItem[] = [
  { href: "/profile/orders", title: "Orders", icon: Package },
  // The profile's root lists saved products, so it only lights up there.
  { href: "/profile", title: "Products", icon: ShoppingBag, exact: true },
  { href: "/profile/collections", title: "Collections", icon: BookCopy },
  { href: "/profile/articles", title: "Articles", icon: Newspaper },
  { href: "/profile/events", title: "Events", icon: PartyPopper },
  { href: "/profile/gallery", title: "Gallery", icon: ImageIcon },
  { href: "/profile/settings", title: "Settings", icon: Settings },
];

/**
 * A customer's profile, in the same frame as the admin and brand
 * dashboards: who they are, Edit profile and the sections in the sidebar,
 * sign-out at its foot.
 */
const ProfileLayout = ({ children }: { children: React.ReactNode }) => {
  const customerProfile = useCustomerProfile();

  const identity = customerProfile ? (
    <DashboardIdentity
      avatar={
        <UserAvatar
          src={customerProfile.profile_picture}
          name={customerProfile.display_name}
          size={48}
          priority
        />
      }
      name={customerProfile.display_name}
      detail={customerProfile.email}
      action={
        <EditProfileDialog
          trigger={
            <Button
              variant="outline"
              className="w-full rounded-full bg-transparent dark:bg-transparent"
            >
              <Pencil />
              Edit profile
            </Button>
          }
        />
      }
    />
  ) : (
    <div className="w-full flex-1 space-y-3">
      <div className="flex items-center gap-3">
        <div className="size-12 animate-pulse rounded-full bg-neutral-200 dark:bg-neutral-800" />
        <div className="space-y-2">
          <div className="h-4 w-28 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
          <div className="h-3 w-36 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
        </div>
      </div>
      <div className="h-10 w-full animate-pulse rounded-full bg-neutral-200 dark:bg-neutral-800" />
    </div>
  );

  return (
    <DashboardShell identity={identity} nav={nav}>
      {children}
    </DashboardShell>
  );
};

export default ProfileLayout;
