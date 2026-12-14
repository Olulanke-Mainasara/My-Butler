"use client";

import { Link } from "next-view-transitions";
import { GiNewspaper, GiPhotoCamera, GiShirt, GiTicket } from "react-icons/gi";
import {
  Bell,
  CalendarDays,
  Factory,
  LogIn,
  Package,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Stars,
  Store,
  User,
  UserPlus,
} from "lucide-react";
import { Separator } from "@/components/Shad-UI/separator";
import DrapeLogo from "@/components/Custom-UI/Brand/DrapeLogo";
import { useAuth, useAuthReady } from "@/components/Providers/AllProviders";
import { SELL_HREF } from "@/components/Custom-UI/Home-Page/launch-content";

type FooterLink = { name: string; href: string; icon: React.ReactNode };
type FooterColumn = { title: string; links: FooterLink[] };

const SHOP: FooterColumn = {
  title: "Shop",
  links: [
    { name: "Shop all", href: "/shop", icon: <ShoppingBag className="size-4" /> },
    { name: "Collections", href: "/collections", icon: <GiShirt className="size-4" /> },
    { name: "Brands", href: "/brands", icon: <Factory className="size-4" /> },
    { name: "Events", href: "/events", icon: <GiTicket className="size-4" /> },
    { name: "Event calendar", href: "/calendar", icon: <CalendarDays className="size-4" /> },
  ],
};

const DISCOVER: FooterColumn = {
  title: "Discover",
  links: [
    { name: "Butler", href: "/butler", icon: <Stars className="size-4" /> },
    { name: "Camera", href: "/camera", icon: <GiPhotoCamera className="size-4" /> },
    { name: "News", href: "/news", icon: <GiNewspaper className="size-4" /> },
  ],
};

const CART: FooterLink = { name: "Cart", href: "/cart", icon: <ShoppingCart className="size-4" /> };

const ACCOUNT_SIGNED_IN: FooterColumn = {
  title: "Account",
  links: [
    { name: "Profile", href: "/profile", icon: <User className="size-4" /> },
    { name: "Orders", href: "/profile/orders", icon: <Package className="size-4" /> },
    { name: "Notifications", href: "/notifications", icon: <Bell className="size-4" /> },
    CART,
    { name: "Settings", href: "/profile/settings", icon: <Settings className="size-4" /> },
  ],
};

const ACCOUNT_SIGNED_OUT: FooterColumn = {
  title: "Account",
  links: [
    { name: "Sign in", href: "/auth/login", icon: <LogIn className="size-4" /> },
    { name: "Create an account", href: "/auth/signup", icon: <UserPlus className="size-4" /> },
    CART,
  ],
};

// Brand signup only makes sense signed out: a signed-in customer can't also
// open a brand account.
const FOR_BRANDS: FooterColumn = {
  title: "For brands",
  links: [{ name: "Sell on Drape", href: SELL_HREF, icon: <Store className="size-4" /> }],
};

const Footer = () => {
  const user = useAuth();
  const authReady = useAuthReady();

  // Until the session is known, leave out anything that depends on it, so a
  // signed-in visitor never sees "Sign in" flash up.
  const columns: FooterColumn[] = !authReady
    ? [SHOP, DISCOVER]
    : user
      ? [SHOP, DISCOVER, ACCOUNT_SIGNED_IN]
      : [SHOP, DISCOVER, ACCOUNT_SIGNED_OUT, FOR_BRANDS];

  return (
    <footer className="bg-darkBackground dark:bg-lightBackground/5 dark:border-t dark:border-neutral-800">
      <div className="px-4 py-16 md:px-5">
        <div className="flex flex-col gap-12 lg:flex-row lg:justify-between">
          <div className="space-y-3">
            <Link href="/" aria-label="Drape home" className="inline-block text-white">
              <DrapeLogo size={32} threadClassName="stroke-brandDark" />
            </Link>
            <p className="max-w-xs text-sm text-neutral-400">
              Fashion, curated by people and sharpened by your AI stylist.
              Discover brands, collections, and events made for you.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-4 lg:flex lg:gap-20 xl:gap-28">
            {columns.map((column) => (
              <div key={column.title} className="space-y-4">
                <p className="text-sm font-medium text-neutral-500">{column.title}</p>
                <ul className="space-y-3">
                  {column.links.map((link) => (
                    <li key={link.name}>
                      <Link
                        href={link.href}
                        className="flex items-center gap-2 text-sm text-neutral-300 transition-colors hover:text-brandDark"
                      >
                        {link.icon}
                        {link.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <Separator className="my-10 bg-neutral-800" />

        <div className="flex flex-col items-center justify-between gap-4 text-sm text-neutral-500 md:flex-row">
          <p>&copy; {new Date().getFullYear()} Drape. All rights reserved.</p>
          <p>Made for people who&rsquo;d rather let Butler decide.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
