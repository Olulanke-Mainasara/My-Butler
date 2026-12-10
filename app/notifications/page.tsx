"use client";

import NotificationsPanel from "@/components/Custom-UI/Notifications/NotificationsPanel";
import { useNotifications } from "@/components/Providers/AllProviders";
import {
  useBrandProfile,
  useCustomerProfile,
} from "@/components/Providers/UserProvider";
import { ProfileStatusFallback } from "@/components/Custom-UI/Placeholders/ProfileStatusFallback";

const Notifications = () => {
  const customerProfile = useCustomerProfile();
  const brandProfile = useBrandProfile();
  const notifications = useNotifications();
  const unread = notifications?.filter((n) => n.is_read === false).length ?? 0;

  return (
    <div className="px-4 pt-24 pb-10 md:px-5">
      <div className="mx-auto max-w-2xl">
        <header className="mb-6 flex items-end justify-between gap-4 border-b pb-6">
          <h1 className="text-5xl font-semibold tracking-tight md:text-6xl">Notifications</h1>
          {unread > 0 && <p className="pb-2 text-sm text-neutral-500">{unread} unread</p>}
        </header>

        {!customerProfile && !brandProfile ? (
          <ProfileStatusFallback info="your recent notifications" />
        ) : (
          <NotificationsPanel
            notifications={notifications}
            className="h-[calc(100dvh-16rem)] min-h-96"
          />
        )}
      </div>
    </div>
  );
};

export default Notifications;
