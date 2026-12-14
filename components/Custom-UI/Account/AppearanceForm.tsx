"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import React from "react";
import { toast } from "sonner";
import { Button } from "@/components/Shad-UI/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/Shad-UI/form";
import { RadioGroup, RadioGroupItem } from "@/components/Shad-UI/radio-group";
import { useTheme } from "next-themes";
import { appearanceFormSchema } from "@/lib/forms/schemas";
import { useMounted } from "@/hooks/use-mounted";
import { cn } from "@/lib/utils";

type AppearanceFormValues = z.infer<typeof appearanceFormSchema>;
type Theme = AppearanceFormValues["theme"];

const OPTIONS: { value: Theme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

/** A tiny mock page in one theme. Widths are fractions so it fits any card. */
function MiniPage({ dark }: { dark: boolean }) {
  const page = dark ? "bg-slate-950" : "bg-[#ecedef]";
  const card = dark ? "bg-slate-800" : "bg-white";
  const line = dark ? "bg-slate-400" : "bg-[#ecedef]";
  return (
    <div className={cn("h-full space-y-2 p-2", page)}>
      <div className={cn("space-y-2 rounded-md p-2 shadow-sm", card)}>
        <div className={cn("h-2 w-3/4 rounded-lg", line)} />
        <div className={cn("h-2 w-full rounded-lg", line)} />
      </div>
      {[0, 1].map((i) => (
        <div key={i} className={cn("flex items-center gap-2 rounded-md p-2 shadow-sm", card)}>
          <div className={cn("size-4 shrink-0 rounded-full", line)} />
          <div className={cn("h-2 flex-1 rounded-lg", line)} />
        </div>
      ))}
    </div>
  );
}

function ThemePreview({ theme }: { theme: Theme }) {
  if (theme !== "system") return <MiniPage dark={theme === "dark"} />;
  // System follows the device, so show half of each.
  return (
    <div className="grid grid-cols-2">
      <div className="overflow-hidden">
        <MiniPage dark={false} />
      </div>
      <div className="overflow-hidden">
        <MiniPage dark />
      </div>
    </div>
  );
}

export function AppearanceForm() {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();

  const form = useForm<AppearanceFormValues>({
    resolver: zodResolver(appearanceFormSchema),
    defaultValues: {
      theme: theme === "light" || theme === "dark" ? theme : "system",
    },
  });

  function onSubmit(data: AppearanceFormValues) {
    setTheme(data.theme);
    toast.success("Appearance updated successfully");
  }

  if (!mounted) {
    return null;
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <FormField
          control={form.control}
          name="theme"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormLabel>Theme</FormLabel>
              <FormDescription>
                Pick light or dark, or let Drape follow your device&apos;s setting.
              </FormDescription>
              <FormMessage />
              <RadioGroup
                onValueChange={field.onChange}
                defaultValue={field.value}
                className="grid max-w-2xl grid-cols-3 gap-3 pt-2 md:gap-6"
              >
                {OPTIONS.map((option) => (
                  <FormItem key={option.value}>
                    <FormLabel className="block cursor-pointer">
                      <FormControl>
                        <RadioGroupItem value={option.value} className="sr-only" />
                      </FormControl>
                      <div
                        className={cn(
                          "overflow-hidden rounded-md border-2 p-1",
                          field.value === option.value
                            ? "border-darkBackground dark:border-white"
                            : "border-neutral-400 hover:border-darkBackground dark:border-neutral-600 dark:hover:border-white",
                        )}
                      >
                        <div className="overflow-hidden rounded-sm">
                          <ThemePreview theme={option.value} />
                        </div>
                      </div>
                      <span className="block w-full p-2 text-center font-normal">
                        {option.label}
                      </span>
                    </FormLabel>
                  </FormItem>
                ))}
              </RadioGroup>
            </FormItem>
          )}
        />

        <Button type="submit" className="text-base w-full md:w-fit">
          Update preferences
        </Button>
      </form>
    </Form>
  );
}
