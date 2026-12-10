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
import { BellDot } from "lucide-react";
import NotificationCard from "../Cards/NotificationCard";
import { useNotifications } from "@/components/Providers/AllProviders";
import {
  useBrandProfile,
  useCustomerProfile,
} from "@/components/Providers/UserProvider";
import { NotificationsPlaceholder } from "../Placeholders/NotificationsPlaceholder";
import { usePathname } from "next/navigation";
import { ProfileStatusFallback } from "../Placeholders/ProfileStatusFallback";
export default function NotificationsDrawerTrigger() {
  const [open, setOpen] = React.useState(false);
  const [openMobile, setOpenMobile] = React.useState(false);
  const customerProfile = useCustomerProfile();
  const brandProfile = useBrandProfile();
  // Brands get notifications too (new orders), read by brand_id.
  const signedIn = !!customerProfile || !!brandProfile;
  const pathname = usePathname();
  const notifications = useNotifications();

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
            <BellDot />
          </DrawerTrigger>
          <DrawerContent className="h-[65dvh] max-h-[90dvh]">
            <DrawerHeader className="text-left pb-0">
              <DrawerTitle>Notifications</DrawerTitle>
              <DrawerDescription>
                Preview your recent notifications.
              </DrawerDescription>
            </DrawerHeader>
            {!signedIn ? (
              <ProfileStatusFallback
                info="your recent notifications"
                close={setOpenMobile}
              />
            ) : (
              <section className="px-4 pb-4 h-full overflow-y-scroll">
                {!notifications || notifications.length === 0 ? (
                  <NotificationsPlaceholder />
                ) : (
                  notifications.map((item, index) => (
                    <NotificationCard key={index} item={item} />
                  ))
                )}
              </section>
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
          <DialogTrigger asChild className="cursor-pointer">
            <BellDot />
          </DialogTrigger>
          <DialogContent className="sm:max-w-181.25 h-fit max-h-[55dvh] xl:max-h-[70dvh] gap-0">
            <DialogHeader className="pb-0">
              <DialogTitle>Notifications</DialogTitle>
              <DialogDescription>
                Preview your recent notifications.
              </DialogDescription>
            </DialogHeader>
            {!signedIn ? (
              <ProfileStatusFallback
                info="your recent notifications"
                close={setOpen}
              />
            ) : (
              <>
                <section className="pt-3 pb-4 h-full overflow-y-scroll">
                  {!notifications || notifications.length === 0 ? (
                    <NotificationsPlaceholder />
                  ) : (
                    notifications.map((item, index) => (
                      <NotificationCard key={index} item={item} />
                    ))
                  )}
                </section>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}
