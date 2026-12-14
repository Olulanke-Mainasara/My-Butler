"use client";

import { KeyRound } from "lucide-react";
import { Button } from "@/components/Shad-UI/button";
import { AppearanceForm } from "@/components/Custom-UI/Account/AppearanceForm";
import {
  ChangePasswordDialog,
  useHasPassword,
} from "@/components/Custom-UI/Account/ChangePasswordDialog";
import { ClearChatHistory, SignOutOtherDevices } from "@/components/Custom-UI/Account/AccountActions";

/** A setting with its explanation on the left and its action on the right. */
function SettingRow({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 border-t pt-6 md:flex-row md:items-center md:justify-between md:gap-10">
      <div className="space-y-1">
        <h2 className="text-2xl font-medium">{title}</h2>
        <p className="max-w-xl opacity-70">{description}</p>
      </div>
      {action}
    </section>
  );
}

export default function ProfileSettingsPage() {
  const hasPassword = useHasPassword();

  return (
    <div className="flex flex-col gap-8 pb-6">
      <div className="space-y-1 text-center md:text-left">
        <h1 className="text-4xl font-bold tracking-tight">Settings</h1>
        <p className="text-neutral-400">How Drape looks, and how your account is kept safe.</p>
      </div>

      <section className="flex flex-col gap-6 border-t pt-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-medium">Appearance</h2>
          <p className="opacity-70">Choose a light or dark theme, or match your device.</p>
        </div>
        <AppearanceForm />
      </section>

      <SettingRow
        title="Password"
        description={
          hasPassword
            ? "Change the password you sign in with."
            : "You sign in with Google. Add a password to sign in with your email too."
        }
        action={
          <ChangePasswordDialog
            trigger={
              <Button variant="outline" className="w-full rounded-full md:w-fit">
                <KeyRound />
                {hasPassword ? "Change password" : "Set a password"}
              </Button>
            }
          />
        }
      />

      <SettingRow
        title="Other devices"
        description="Signed in on a shared or lost device? Sign out everywhere except here."
        action={<SignOutOtherDevices />}
      />

      <SettingRow
        title="Butler chat history"
        description="Delete every conversation you've had with Butler, including any photos you sent."
        action={<ClearChatHistory />}
      />
    </div>
  );
}
