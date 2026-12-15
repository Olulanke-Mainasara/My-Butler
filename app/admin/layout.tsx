"use client";

import React from "react";
import { LayoutGrid, Receipt, Settings, ShieldX, Store, Users } from "lucide-react";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { useAuth, useAuthReady } from "@/components/Providers/AllProviders";
import UserAvatar from "@/components/Custom-UI/Avatar/UserAvatar";
import {
  DashboardIdentity,
  DashboardShell,
  type DashboardNavItem,
} from "@/components/Custom-UI/Dashboard/DashboardShell";
import { EmptyState } from "@/components/Custom-UI/Dashboard/kit";
import {
  getAdminProfile,
  getOrdersNeedingReview,
  getPendingBrands,
  getRefundsToApprove,
} from "@/lib/data/fetches";
import { adminDisplayName } from "@/components/Custom-UI/Dashboard/admin-name";

const AdminLayout = ({ children }: { children: React.ReactNode }) => {
  const user = useAuth();
  const authReady = useAuthReady();
  const { data: admin, isLoading } = useQuery(getAdminProfile(user?.id ?? ""), {
    enabled: !!user?.id,
  });

  // Shared with the overview's "Needs attention" (same queries, one fetch).
  const { data: pendingBrands } = useQuery(getPendingBrands(), { enabled: !!admin });
  const { data: refunds } = useQuery(getRefundsToApprove(), { enabled: !!admin });
  const { data: reviews } = useQuery(getOrdersNeedingReview(), { enabled: !!admin });

  if (!authReady || (user && isLoading)) {
    return (
      <div className="min-h-dvh pt-16 lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
        <div className="hidden border-r lg:block" />
        <div className="space-y-6 px-4 py-8 md:px-6 lg:px-10">
          <div className="h-12 w-80 max-w-full animate-pulse rounded-lg bg-neutral-200 dark:bg-neutral-800" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-36 animate-pulse rounded-2xl bg-neutral-200/70 dark:bg-neutral-900" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="grid min-h-dvh place-items-center px-4 pt-16">
        <EmptyState icon={ShieldX} title="Not authorised" className="w-full max-w-md">
          This part of Drape is for site admins only.
        </EmptyState>
      </div>
    );
  }

  const name = adminDisplayName(admin, user?.email);
  const nav: DashboardNavItem[] = [
    { href: "/admin", title: "Overview", icon: LayoutGrid, exact: true },
    { href: "/admin/brands", title: "Brands", icon: Store, badge: pendingBrands?.length },
    {
      href: "/admin/orders",
      title: "Orders",
      icon: Receipt,
      badge: (refunds?.length ?? 0) + (reviews?.length ?? 0),
    },
    { href: "/admin/customers", title: "Customers", icon: Users },
    { href: "/admin/settings", title: "Settings", icon: Settings },
  ];

  return (
    <DashboardShell
      nav={nav}
      identity={
        <DashboardIdentity
          avatar={<UserAvatar src={admin.profile_picture} name={name} size={44} priority />}
          name={name}
          detail="Drape admin"
        />
      }
    >
      {children}
    </DashboardShell>
  );
};

export default AdminLayout;
