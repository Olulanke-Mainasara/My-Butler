"use client";

import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { cn } from "@/lib/utils";
import { Button } from "@/components/Shad-UI/button";
import { Card, CardContent } from "@/components/Shad-UI/card";
import { Input } from "@/components/Shad-UI/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/Shad-UI/form";
import Image from "next/image";
import { Link } from "next-view-transitions";
import { Icons } from "@/components/Custom-UI/icons";
import { supabase } from "@/lib/supabase/client";
import { toast } from "sonner";
import { getURL } from "@/lib/utils";
import { useAuth } from "@/components/Providers/AllProviders";
import { ChangePasswordForm } from "./change-password-form";
import LightResetImg from "@/public/AuthImgs/reset-light.svg";
import DarkResetImg from "@/public/AuthImgs/reset-dark.svg";
import { useTheme } from "next-themes";
import { resetPasswordRequestSchema } from "@/lib/schemas";

type ResetPasswordFormValues = z.infer<typeof resetPasswordRequestSchema>;

export function ResetPasswordForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const { theme } = useTheme();
  const userSession = useAuth();

  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordRequestSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setError("");
    setLoading(true);

    const { error } = await supabase.auth.resetPasswordForEmail(
      values.email,
      {
        // getURL() already ends with "/".
        redirectTo: `${getURL()}auth/forgot-password`,
      }
    );

    if (error) {
      setError(error.message);
    } else {
      toast.success("Password reset email sent");
    }

    setLoading(false);
  };

  return !userSession ? (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden">
        <CardContent className="grid p-0 md:grid-cols-2">
          <Form {...form}>
            <form
              className="p-6 md:p-8"
              onSubmit={form.handleSubmit(onSubmit)}
            >
              <div className="flex flex-col gap-6">
                <div className="flex flex-col items-center text-center">
                  <h1 className="text-2xl font-bold">
                    Don&apos;t worry, it happens
                  </h1>
                  <p className="text-neutral-500 dark:text-neutral-400">
                    Enter your email to reset your password
                  </p>
                </div>
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem className="grid gap-2">
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="m@example.com"
                          disabled={loading}
                          className="disabled:cursor-not-allowed disabled:opacity-50"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full text-base flex items-center gap-1 disabled:opacity-50"
                >
                  {loading && (
                    <Icons.spinner className="w-6 h-6 animate-spin" />
                  )}
                  Send email
                </Button>
                <div className="text-center text-red-600">
                  <p>{error && `${error}, please try again`}</p>
                </div>
                <div className="text-center text-sm flex gap-1 justify-center">
                  Remember your password?{""}
                  <Link
                    href="/auth/login"
                    className="underline underline-offset-4"
                  >
                    Login
                  </Link>
                </div>
              </div>
            </form>
          </Form>
          <div className="relative hidden bg-lightBackground md:block dark:bg-neutral-800">
            <Image
              fill
              src={theme === "dark" ? DarkResetImg : LightResetImg}
              suppressHydrationWarning
              alt="Image"
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>
        </CardContent>
      </Card>
      <div className="text-balance text-center text-xs text-neutral-500 [&_a]:underline [&_a]:underline-offset-4 hover:[&_a]:text-neutral-900 dark:text-neutral-400 dark:hover:[&_a]:text-neutral-50">
        By clicking send email, you agree to our{" "}
        <a href="#">Terms of Service</a> and <a href="#">Privacy Policy</a>.
      </div>
    </div>
  ) : (
    <ChangePasswordForm />
  );
}
