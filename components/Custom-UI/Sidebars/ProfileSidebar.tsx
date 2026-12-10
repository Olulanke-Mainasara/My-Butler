"use client";

import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/Shad-UI/button";
import { Link } from "next-view-transitions";

interface SidebarNavProps extends React.HTMLAttributes<HTMLElement> {
  items: {
    id: number;
    href: string;
    title: string;
    icon: React.JSX.Element;
  }[];
}

export function ProfileSidebar({
  className,
  items,
  ...props
}: SidebarNavProps) {
  const pathname = usePathname();

  // Get only the base path
  const basePath = pathname?.split("/").slice(0, 3).join("/");

  return (
    <nav
      className={cn(
        "flex gap-2 overflow-x-auto lg:flex-col lg:gap-1.5 scrollbar-none",
        className,
      )}
      {...props}
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={basePath === item.href ? "page" : undefined}
          className={cn(
            buttonVariants({ variant: "ghost" }),
            "shrink-0 justify-start rounded-full text-base transition-colors duration-150",
            basePath === item.href
              ? "bg-black text-white hover:bg-black hover:text-white dark:bg-white dark:text-black dark:hover:bg-white dark:hover:text-black"
              : "text-neutral-600 hover:bg-neutral-100 hover:text-current dark:text-neutral-400 dark:hover:bg-neutral-900",
          )}
        >
          {item.icon}
          {item.title}
        </Link>
      ))}
    </nav>
  );
}
