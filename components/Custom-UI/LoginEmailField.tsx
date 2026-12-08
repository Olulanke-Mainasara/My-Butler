"use client";

import { useAuth } from "@/components/Providers/AllProviders";
import { Input } from "@/components/Shad-UI/input";
import { Label } from "@/components/Shad-UI/label";

/**
 * Read-only display of the email the account logs in with. Shown next to
 * the editable contact email in Settings so nobody mistakes one for the
 * other: editing the contact email never changed the login email.
 */
export function LoginEmailField() {
  const userSession = useAuth();

  return (
    <div className="space-y-2">
      <Label htmlFor="login-email">Login email</Label>
      <Input
        id="login-email"
        value={userSession?.email ?? ""}
        readOnly
        disabled
      />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The email you log in with and where password reset links are sent. It
        can&apos;t be changed here.
      </p>
    </div>
  );
}
