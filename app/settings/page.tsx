"use client";

import { ProfileForm } from "./profile-form";
import { useCustomerProfile } from "@/components/Providers/UserProvider";
import { ProfileStatusFallback } from "@/components/Custom-UI/Placeholders/ProfileStatusFallback";
import React from "react";

const Settings = () => {
  const customerProfile = useCustomerProfile();
  return (
    <div className="h-full flex flex-col gap-6">
      <div>
        <h3 className="text-2xl font-medium">Profile</h3>
        <p className="opacity-70">
          This is how others will see you on the site.
        </p>
      </div>
      <hr />
      {customerProfile ? (
        <ProfileForm />
      ) : (
        <ProfileStatusFallback info="your settings" />
      )}
    </div>
  );
};

export default Settings;
