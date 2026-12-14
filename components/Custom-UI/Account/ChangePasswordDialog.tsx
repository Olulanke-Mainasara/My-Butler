"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/Shad-UI/button";
import { Input } from "@/components/Shad-UI/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/Shad-UI/form";
import { Icons } from "@/components/Custom-UI/icons";
import { ResponsiveDialog } from "@/components/Custom-UI/ResponsiveDialog";
import { useAuth } from "@/components/Providers/AllProviders";
import { supabase } from "@/lib/supabase/client";
import { accountPasswordSchema } from "@/lib/forms/schemas";

type PasswordValues = z.infer<typeof accountPasswordSchema>;

/**
 * Accounts that signed up with Google have no password yet, so they set one
 * instead of changing it.
 */
export function useHasPassword() {
  const user = useAuth();
  const providers = user?.app_metadata?.providers as string[] | undefined;
  return providers ? providers.includes("email") : true;
}

export function ChangePasswordDialog({ trigger }: { trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const hasPassword = useHasPassword();

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={setOpen}
      trigger={trigger}
      title={hasPassword ? "Change password" : "Set a password"}
      description={
        hasPassword
          ? "Enter your current password, then choose a new one."
          : "Add a password so you can also sign in with your email."
      }
    >
      <PasswordForm hasPassword={hasPassword} onDone={() => setOpen(false)} />
    </ResponsiveDialog>
  );
}

function PasswordForm({ hasPassword, onDone }: { hasPassword: boolean; onDone: () => void }) {
  const user = useAuth();
  const [saving, setSaving] = useState(false);
  const form = useForm<PasswordValues>({
    resolver: zodResolver(accountPasswordSchema),
    defaultValues: { currentPassword: "", password: "", confirmPassword: "" },
  });

  async function onSubmit(values: PasswordValues) {
    if (!user?.email) return;
    if (hasPassword && !values.currentPassword) {
      form.setError("currentPassword", { message: "Enter your current password." });
      return;
    }

    setSaving(true);
    try {
      // Supabase doesn't ask for the old password when changing it, so check
      // it here: someone at an unlocked laptop shouldn't be able to lock the
      // owner out.
      if (hasPassword) {
        const { error } = await supabase.auth.signInWithPassword({
          email: user.email,
          password: values.currentPassword,
        });
        if (error) {
          form.setError("currentPassword", { message: "That isn't your current password." });
          return;
        }
      }

      const { error } = await supabase.auth.updateUser({ password: values.password });
      if (error) {
        form.setError("password", { message: error.message });
        return;
      }

      toast.success(hasPassword ? "Password changed" : "Password set");
      onDone();
    } finally {
      setSaving(false);
    }
  }

  const field = (
    name: keyof PasswordValues,
    label: string,
    autoComplete: "current-password" | "new-password",
  ) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input type="password" autoComplete={autoComplete} disabled={saving} {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        {hasPassword && field("currentPassword", "Current password", "current-password")}
        {field("password", "New password", "new-password")}
        {field("confirmPassword", "Confirm new password", "new-password")}
        <Button type="submit" disabled={saving} className="w-full rounded-full text-base">
          {saving && <Icons.spinner className="animate-spin" />}
          {hasPassword ? "Change password" : "Set password"}
        </Button>
      </form>
    </Form>
  );
}
