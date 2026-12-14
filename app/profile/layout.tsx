"use client";

import UserAvatar from "@/components/Custom-UI/Avatar/UserAvatar";
import { ProfileSidebar } from "@/components/Custom-UI/Sidebars/ProfileSidebar";
import { useCustomerProfile } from "@/components/Providers/UserProvider";
import { Button } from "@/components/Shad-UI/button";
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
import { EditProfileDialog } from "@/components/Custom-UI/Account/EditProfileDialog";
import React from "react";

const ProfileSidebarItems = [
  {
    id: 0,
    href: "/profile/orders",
    title: "Orders",
    icon: <Package />,
  },
  {
    id: 1,
    href: "/profile",
    title: "Products",
    icon: <ShoppingBag />,
  },
  {
    id: 2,
    href: "/profile/collections",
    title: "Collections",
    icon: <BookCopy />,
  },
  {
    id: 3,
    href: "/profile/articles",
    title: "Articles",
    icon: <Newspaper />,
  },
  {
    id: 4,
    href: "/profile/events",
    title: "Events",
    icon: <PartyPopper />,
  },
  {
    id: 5,
    href: "/profile/gallery",
    title: "Gallery",
    icon: <ImageIcon />,
  },
  {
    id: 6,
    href: "/profile/settings",
    title: "Settings",
    icon: <Settings />,
  },
];

const ProfileLayout = ({ children }: { children: React.ReactNode }) => {
  const customerProfile = useCustomerProfile();

  return (
    <div className="px-4 xl:px-3 pt-16 pb-4 xl:pb-5 h-screen overflow-y-scroll flex flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:justify-between lg:items-center">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-2">
          <div className="flex items-center gap-2">
            {!customerProfile ? (
              <div className="flex items-center gap-2">
                <div className="w-14 h-14 rounded-full bg-neutral-200 dark:bg-neutral-800 animate-pulse" />
                <div className="space-y-2">
                  <div className="h-6 w-40 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse" />
                  <div className="h-4 w-32 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse" />
                </div>
              </div>
            ) : (
              <>
                <UserAvatar
                  src={customerProfile?.profile_picture}
                  name={customerProfile?.display_name}
                  size={64}
                />
                <div className="space-y-0.5">
                  <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
                    {customerProfile?.display_name}
                  </h1>
                  <p className="text-neutral-500">{customerProfile?.email}</p>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex gap-4">
          <EditProfileDialog
            trigger={
              <Button variant="outline" className="w-full rounded-full bg-transparent md:w-fit dark:bg-transparent">
                <Pencil />
                Edit profile
              </Button>
            }
          />
        </div>
      </div>
      <hr />
      <div className="flex flex-col gap-4 lg:gap-8 lg:flex-row lg:space-y-0 h-full overflow-scroll">
        <aside className="lg:w-2/12">
          <ProfileSidebar
            items={ProfileSidebarItems}
            className="overflow-scroll scrollbar-hide"
          />
        </aside>
        <div className="h-full overflow-y-scroll w-full">{children}</div>
      </div>
    </div>
  );
};

export default ProfileLayout;
