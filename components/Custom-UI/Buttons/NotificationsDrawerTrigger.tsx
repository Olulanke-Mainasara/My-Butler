import React from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/Shad-UI/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/Shad-UI/drawer";
import { Bell } from "lucide-react";
import NotificationsPanel from "../Notifications/NotificationsPanel";
import { useNotifications } from "@/components/Providers/AllProviders";
import {
  useBrandProfile,
  useCustomerProfile,
} from "@/components/Providers/UserProvider";
import { usePathname } from "next/navigation";
import { ProfileStatusFallback } from "../Placeholders/ProfileStatusFallback";
/** The bell, with a dot while anything is unread. */
function BellIcon({
  unread,
  ...props
}: React.ComponentProps<"button"> & { unread: boolean }) {
  return (
    <button
      type="button"
      aria-label={unread ? "Notifications, some unread" : "Notifications"}
      className="relative flex cursor-pointer items-center transition-transform duration-150 ease-out active:scale-90"
      {...props}
    >
      <Bell />
      {unread && (
        <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-brandLight ring-2 ring-lightBackground animate-count-bump dark:bg-brandDark dark:ring-darkBackground" />
      )}
    </button>
  );
}

export default function NotificationsDrawerTrigger() {
  const [open, setOpen] = React.useState(false);
  const [openMobile, setOpenMobile] = React.useState(false);
  const customerProfile = useCustomerProfile();
  const brandProfile = useBrandProfile();
  // Brands get notifications too (new orders), read by brand_id.
  const signedIn = !!customerProfile || !!brandProfile;
  const pathname = usePathname();
  const notifications = useNotifications();
  const unread = !!notifications?.some((n) => n.is_read === false);

  // Close when the page changes (a link in a notification's detail, say).
  const [shownOn, setShownOn] = React.useState(pathname);
  if (shownOn !== pathname) {
    setShownOn(pathname);
    setOpen(false);
    setOpenMobile(false);
  }

  return (
    <>
      <div
        suppressHydrationWarning
        className={`md:hidden ${
          pathname === "/camera" || pathname === "/combine/personal"
            ? "hidden"
            : ""
        }`}
      >
        <Drawer open={openMobile} onOpenChange={setOpenMobile}>
          <DrawerTrigger asChild>
            <BellIcon unread={unread} />
          </DrawerTrigger>
          <DrawerContent className="h-[75dvh] max-h-[90dvh]">
            <DrawerHeader className="text-left pb-0">
              <DrawerTitle>Notifications</DrawerTitle>
              <DrawerDescription>
                Order updates and news from Drape.
              </DrawerDescription>
            </DrawerHeader>
            {!signedIn ? (
              <ProfileStatusFallback
                info="your recent notifications"
                close={setOpenMobile}
              />
            ) : (
              <NotificationsPanel
                notifications={notifications}
                className="min-h-0 flex-1 px-3 pt-3 pb-4"
                onNavigate={() => setOpenMobile(false)}
              />
            )}
          </DrawerContent>
        </Drawer>
      </div>

      <div
        className={`hidden ${
          pathname === "/camera" || pathname === "/combine/personal"
            ? "md:hidden"
            : "md:block"
        }`}
      >
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <BellIcon unread={unread} />
          </DialogTrigger>
          <DialogContent className="flex h-[70dvh] max-h-160 flex-col gap-0 sm:max-w-xl">
            <DialogHeader className="pb-0">
              <DialogTitle>Notifications</DialogTitle>
              <DialogDescription>
                Order updates and news from Drape.
              </DialogDescription>
            </DialogHeader>
            {!signedIn ? (
              <ProfileStatusFallback
                info="your recent notifications"
                close={setOpen}
              />
            ) : (
              <NotificationsPanel
                notifications={notifications}
                className="-mx-3 min-h-0 flex-1 px-0 pt-4"
                onNavigate={() => setOpen(false)}
              />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}
