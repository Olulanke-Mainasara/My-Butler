"use client";

import { useState } from "react";
import { useCustomerProfile } from "@/components/Providers/UserProvider";
import { ProfileStatusFallback } from "@/components/Custom-UI/Placeholders/ProfileStatusFallback";
import { ResponsiveDialog } from "@/components/Custom-UI/ResponsiveDialog";
import { ProfileForm } from "./ProfileForm";

/** The profile form in a dialog (drawer on phones). Closes once it saves. */
export function EditProfileDialog({ trigger }: { trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const customerProfile = useCustomerProfile();

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={setOpen}
      trigger={trigger}
      title="Edit profile"
      description="This is how others will see you on Drape."
    >
      {customerProfile ? (
        <ProfileForm onSaved={() => setOpen(false)} />
      ) : (
        <ProfileStatusFallback info="your profile" close={setOpen} />
      )}
    </ResponsiveDialog>
  );
}
