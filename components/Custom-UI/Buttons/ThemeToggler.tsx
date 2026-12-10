"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

/**
 * One icon that flips between light and dark. Both icons are always
 * rendered and swapped with the `dark:` variant, so the button never
 * renders the wrong icon before the theme is known on the client.
 */
export function ThemeToggler({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className={cn(
        "relative inline-flex size-8 shrink-0 items-center justify-center rounded-full text-current transition-transform duration-150 ease-out hover:opacity-70 active:scale-90 cursor-pointer",
        className,
      )}
    >
      <Sun className="size-5 rotate-0 scale-100 transition-transform duration-300 ease-out dark:-rotate-90 dark:scale-0" />
      <Moon className="absolute size-5 rotate-90 scale-0 transition-transform duration-300 ease-out dark:rotate-0 dark:scale-100" />
      <span className="sr-only">Switch between light and dark theme</span>
    </button>
  );
}
