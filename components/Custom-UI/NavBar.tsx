import { ThemeToggler } from "../Custom-UI/Buttons/ThemeToggler";
import NotificationsDrawerTrigger from "../Custom-UI/Buttons/NotificationsDrawerTrigger";
import CartDrawerTrigger from "../Custom-UI/Buttons/CartDrawerTrigger";
import { SidebarTrigger } from "../Shad-UI/sidebar";
import { Link } from "next-view-transitions";
import { usePathname } from "next/navigation";
import { useCustomerProfile } from "../Providers/UserProvider";
import { User } from "lucide-react";
import DrapeLogo from "@/components/Custom-UI/Brand/DrapeLogo";
import UserAvatar from "@/components/Custom-UI/Avatar/UserAvatar";
import { useSyncExternalStore } from "react";

// Past this many pixels the navbar takes on its background.
const SCROLL_THRESHOLD = 8;

function subscribeToScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

/** Whether the page has scrolled; only changes when it crosses the threshold. */
function useScrolled() {
  return useSyncExternalStore(
    subscribeToScroll,
    () => window.scrollY > SCROLL_THRESHOLD,
    () => false,
  );
}

const links = [
  { name: "Shop", href: "/shop" },
  { name: "Collections", href: "/collections" },
  { name: "Brands", href: "/brands" },
  { name: "Events", href: "/events" },
  { name: "News", href: "/news" },
];

const NavBar = () => {
  const pathname = usePathname();
  const customerProfile = useCustomerProfile();
  const isOverlayPage = pathname === "/camera";
  const inDashboard = pathname.startsWith("/brand-dashboard");
  const scrolled = useScrolled();
  // At the top of the homepage the navbar sits on the hero photo, so it
  // goes white until the visitor scrolls.
  const overHero = pathname === "/" && !scrolled;

  // Auth pages are full-screen splits with their own logo.
  if (pathname.startsWith("/auth")) return null;

  return (
    <header
      className={`fixed z-50 top-0 w-full h-16 border-b transition-[background-color,border-color,color] duration-300 ease-out ${
        isOverlayPage
          ? "border-transparent bg-transparent text-white"
          : scrolled
            ? "bg-lightBackground dark:bg-darkBackground"
            : `border-transparent bg-transparent ${overHero ? "text-white" : ""}`
      }`}
    >
      <div className="flex items-center justify-between w-full h-full py-3 px-4 md:px-5">
        <div className="flex h-full items-center gap-4 md:gap-5">
          {!inDashboard && <SidebarTrigger />}

          <Link
            href={inDashboard ? "/brand-dashboard" : "/"}
            aria-label="Drape home"
            // A flex box, not inline text: inline, the logo would sit on the
            // link's text line and drift off the bar's centre line. Flex
            // centres the mark and the letters' cap height on the same line
            // as the menu trigger and icons; the p's tail hangs below.
            className={`flex h-8 items-center leading-none transition-opacity duration-150 hover:opacity-80 ${
              isOverlayPage ? "hidden" : ""
            }`}
          >
            <DrapeLogo size={28} threadClassName={overHero ? "stroke-brandDark" : undefined} />
          </Link>
        </div>

        {/* The camera is full screen: only the menu and profile buttons
            sit over it, no links, cart or notifications. */}
        {!inDashboard && !isOverlayPage && (
          <nav className="hidden md:flex items-center gap-7">
            {links.map((link) => {
              const active =
                pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  className={`group relative py-1 text-[15px] transition-colors duration-150 ${
                    active
                      ? "text-brandLight dark:text-brandDark"
                      : overHero
                        ? // Full white over the photo, with a soft shadow so
                          // light patches of the image can't wash it out.
                          "text-white [text-shadow:0_1px_10px_rgb(0_0_0/0.35)]"
                        : "text-neutral-700 dark:text-neutral-300 hover:text-black dark:hover:text-white"
                  }`}
                >
                  {link.name}
                  {/* Underline grows from the left on hover and stays on the
                      current page. */}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 -bottom-0.5 h-px origin-left bg-current transition-transform duration-200 ease-out ${
                      active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                    }`}
                  />
                </Link>
              );
            })}
          </nav>
        )}

        <div
          className={`flex items-center gap-4 md:gap-5 ${
            pathname.startsWith("/butler") && customerProfile ? "pr-11" : ""
          }`}
        >
          {/* Already on the profile (or one of its tabs): no need to link to it. */}
          {pathname === "/profile" || pathname.startsWith("/profile/") ? null : customerProfile ? (
            <Link
              href="/profile"
              aria-label="Your profile"
              className="rounded-full transition-transform duration-150 ease-out active:scale-95"
            >
              <UserAvatar
                src={customerProfile.profile_picture}
                name={customerProfile.display_name}
                size={32}
              />
            </Link>
          ) : !inDashboard ? (
            <Link href="/auth/login" aria-label="Log in">
              <User />
            </Link>
          ) : null}

          {pathname !== "/cart" && pathname !== "/checkout" && !inDashboard && !isOverlayPage && (
            <CartDrawerTrigger />
          )}

          {inDashboard && <ThemeToggler />}
          {!isOverlayPage && <NotificationsDrawerTrigger />}
        </div>
      </div>
    </header>
  );
};

export default NavBar;
