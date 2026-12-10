import Image from "next/image";
import noNotificationsDark from "@/public/Placeholders/No-Notifications/no-notifications-dark.svg";
import noNotificationsLight from "@/public/Placeholders/No-Notifications/no-notifications-light.svg";

// Both pictures render and CSS picks one, so system dark mode gets the
// right art without waiting for the theme to load.
export function NotificationsPlaceholder() {
  return (
    <section className="flex h-full flex-col items-center justify-center py-6 text-center animate-rise-in">
      <Image src={noNotificationsLight} alt="" className="size-44 md:size-52 dark:hidden" />
      <Image src={noNotificationsDark} alt="" className="hidden size-44 md:size-52 dark:block" />
      <h2 className="mt-2 text-3xl font-semibold tracking-tight">You&apos;re all caught up</h2>
      <p className="mt-2 max-w-xs text-neutral-500">
        Order updates and news from brands you follow will show up here.
      </p>
    </section>
  );
}
