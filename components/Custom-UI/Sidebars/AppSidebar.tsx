"use client";

import UserAvatar from "@/components/Custom-UI/Avatar/UserAvatar";
import React from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/Shad-UI/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/Shad-UI/dropdown-menu";
import { ThemeToggler } from "../Buttons/ThemeToggler";
import { useSidebar } from "@/components/Shad-UI/sidebar";
import { useTransitionRouter } from "next-view-transitions";
import { Link } from "next-view-transitions";
import { supabase } from "@/lib/supabase/client";
import DrapeLogo from "@/components/Custom-UI/Brand/DrapeLogo";
import {
  BellIcon,
  Calendar,
  ChevronUp,
  Factory,
  Home,
  LogIn,
  LogOut,
  ShieldCheck,
  ShoppingCart,
  Stars,
  UserCircle,
  Package,
  Settings,
} from "lucide-react";
import {
  GiNewspaper,
  GiPhotoCamera,
  GiShirt,
  GiShoppingCart,
  GiTicket,
} from "react-icons/gi";
import { useCustomerProfile } from "@/components/Providers/UserProvider";
import { useAuth } from "@/components/Providers/AllProviders";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useIsAdmin } from "@/hooks/use-user-info";

// The sidebar's links, grouped into its sections. Only this component uses
// them, so they live here rather than in a shared data folder.
const groupedNavigation = [
  {
    id: "1",
    title: "Create & Explore",
    links: [
      { id: "1-1", url: "/", icon: <Home />, title: "Home" },
      { id: "1-2", url: "/butler", icon: <Stars />, title: "Butler A.I" },
      {
        id: "1-4",
        url: "/camera",
        icon: <GiPhotoCamera />,
        title: "Take a Photo",
      },
    ],
  },
  {
    id: "2",
    title: "Stay Active",
    links: [
      { id: "3-1", url: "/brands", icon: <Factory />, title: "Brands" },
      { id: "3-2", url: "/shop", icon: <GiShoppingCart />, title: "Shop Now" },
      { id: "3-3", url: "/news", icon: <GiNewspaper />, title: "Latest News" },
      {
        id: "3-4",
        url: "/events",
        icon: <GiTicket />,
        title: "Upcoming Events",
      },
      {
        id: "3-5",
        url: "/collections",
        icon: <GiShirt />,
        title: "Collection Gallery",
      },
    ],
  },
  {
    id: "4",
    title: "Dashboard",
    links: [
      { id: "4-1", title: "Profile", url: "/profile", icon: <UserCircle /> },
      { id: "4-2", title: "Your Cart", url: "/cart", icon: <ShoppingCart /> },
      { id: "4-6", title: "Your orders", url: "/profile/orders", icon: <Package /> },
      { id: "4-3", title: "Calendar", url: "/calendar", icon: <Calendar /> },
      {
        id: "4-4",
        title: "Notifications",
        url: "/notifications",
        icon: <BellIcon />,
      },
      // Admins have no customer profile, so theirs opens /admin/settings
      // instead (see settingsUrl below).
      { id: "4-5", title: "Settings", url: "/profile/settings", icon: <Settings /> },
    ],
  },
];

export function AppSidebar() {
  const customerProfile = useCustomerProfile();
  const user = useAuth();
  const router = useTransitionRouter();
  const pathname = usePathname();
  const { toggleSidebar } = useSidebar();
  const queryClient = useQueryClient();

  // Admin status has nothing to do with role_id (customer vs brand) - it's
  // a separate `admins` table membership check, so this link only shows up
  // for accounts actually in that table, regardless of which profile
  // context they're otherwise using.
  const { isAdmin } = useIsAdmin(user?.id);
  const linkUrl = (link: { id: string; url: string }) =>
    link.id === "4-5" && isAdmin ? "/admin/settings" : link.url;

  const handleSignout = async () => {
    // Only this device. signOut() with no scope ends every session the
    // account has, on every browser and phone.
    const { error } = await supabase.auth.signOut({ scope: "local" });

    if (error) {
      console.error("Error signing out:", error.message);
      return;
    }

    // 🔥 Clear all cached user data
    queryClient.clear();

    toggleSidebar();

    // Optional but recommended for App Router
    router.replace("/auth/login");
  };

  return (
    <Sidebar>
      <SidebarHeader className="flex flex-row items-center justify-between pt-4">
        <DrapeLogo size={32} />
        <div className="flex gap-5 items-center">
          <ThemeToggler />
        </div>
      </SidebarHeader>
      <SidebarSeparator className="bg-lightLine dark:bg-darkLine w-full ml-0" />
      <SidebarContent className="gap-0 px-0">
        {groupedNavigation.map((group) => (
          <SidebarGroup key={group.id} className="pt-0 px-2">
            <SidebarGroupLabel className="text-xs font-medium text-neutral-500 px-2 pt-1">
              {group.title}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">
                {group.links.map((link) => {
                  const url = linkUrl(link);
                  const active = pathname === url;
                  return (
                    <SidebarMenuItem key={link.title}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        size={"default"}
                        onClick={() => {
                          toggleSidebar();
                          router.push(url);
                        }}
                      >
                        <Link href={url}>
                          <span
                            className={`shrink-0 ${
                              active
                                ? "text-brandLight dark:text-brandDark"
                                : "text-neutral-500 dark:text-neutral-400"
                            }`}
                          >
                            {React.cloneElement(link.icon, { size: 20 })}
                          </span>
                          <span>{link.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
            {group.id !== "4" && (
              <SidebarSeparator className="bg-transparent dark:bg-transparent opacity-50" />
            )}
          </SidebarGroup>
        ))}

        {isAdmin && (
          <SidebarGroup className="pt-0 px-2">
            <SidebarGroupLabel className="text-xs font-medium text-neutral-500 px-2 pt-1">
              Admin
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === "/admin"}
                    size={"default"}
                    onClick={() => {
                      toggleSidebar();
                      router.push("/admin");
                    }}
                  >
                    <Link href="/admin">
                      <span
                        className={`shrink-0 ${
                          pathname === "/admin"
                            ? "text-brandLight dark:text-brandDark"
                            : "text-amber-600 dark:text-amber-500"
                        }`}
                      >
                        <ShieldCheck size={20} />
                      </span>
                      <span>Admin Dashboard</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarSeparator className="bg-lightLine dark:bg-darkLine w-full ml-0" />
      <SidebarFooter className="pb-4">
        <SidebarMenu>
          <SidebarMenuItem>
            {customerProfile ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <SidebarMenuButton className="h-12">
                    <UserAvatar
                      src={customerProfile.profile_picture}
                      name={customerProfile.display_name}
                      size={32}
                    />{" "}
                    {customerProfile.display_name}
                    <ChevronUp className="ml-auto" />
                  </SidebarMenuButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  side="top"
                  className="w-(--radix-popper-anchor-width)"
                >
                  <DropdownMenuItem
                    onClick={handleSignout}
                    className="cursor-pointer"
                  >
                    <span className="flex gap-1 items-center">
                      <LogOut /> Sign out
                    </span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <SidebarMenuButton
                asChild
                size={"default"}
                variant={"outline"}
                onClick={() => {
                  toggleSidebar();
                  router.push("/auth/login");
                }}
                className="h-10 rounded-full bg-darkBackground text-white dark:bg-white dark:text-black justify-center hover:bg-neutral-800 hover:text-white transition-colors dark:hover:bg-neutral-700 dark:hover:text-white gap-1"
              >
                <Link href="/auth/login">
                  <LogIn size={20} />
                  <span>Login</span>
                </Link>
              </SidebarMenuButton>
            )}
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
