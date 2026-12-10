"use client";

import { ProfileForm } from "./profile-form";
import { PaymentsSection } from "./payments-section";
import { useBrandProfile } from "@/components/Providers/UserProvider";
import { ProfileStatusFallback } from "@/components/Custom-UI/Placeholders/ProfileStatusFallback";
import React from "react";

const Settings = () => {
  const userProfile = useBrandProfile();
  return (
    <div className="h-full flex flex-col gap-6">
      <div>
        <h3 className="text-2xl font-medium">Profile</h3>
        <p className="opacity-70">Edit how customers see you.</p>
      </div>
      <hr />
      {userProfile ? (
        <>
          <ProfileForm />

          <div>
            <h3 className="text-2xl font-medium">Payments</h3>
            <p className="opacity-70">
              Connect Paystack so you can receive your share of every sale.
            </p>
          </div>
          <hr />
          <PaymentsSection />
        </>
      ) : (
        <ProfileStatusFallback info="your brand settings" />
      )}
    </div>
  );
};

export default Settings;
