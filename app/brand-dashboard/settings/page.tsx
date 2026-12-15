"use client";

import { ProfileForm } from "./profile-form";
import { PaymentsSection } from "./payments-section";
import { useBrandProfile } from "@/components/Providers/UserProvider";
import { ProfileStatusFallback } from "@/components/Custom-UI/Placeholders/ProfileStatusFallback";
import { PageHeader } from "@/components/Custom-UI/Dashboard/kit";
import React from "react";

/** A settings block: what it's for on the left, the form on the right. */
function SettingsBlock({
  id,
  title,
  description,
  children,
}: {
  id?: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="grid scroll-mt-24 gap-6 rounded-2xl border bg-lightSurface p-5 md:p-8 xl:grid-cols-[18rem_minmax(0,1fr)] xl:gap-12 dark:bg-darkSurface"
    >
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        <p className="text-neutral-500">{description}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

const Settings = () => {
  const userProfile = useBrandProfile();
  return (
    <div className="space-y-6">
      <PageHeader title="Settings." aside="How shoppers see you, and how you get paid." />
      {userProfile ? (
        <>
          <SettingsBlock
            title="Brand profile"
            description="Your logo, name and story appear on your storefront and next to every product."
          >
            <ProfileForm />
          </SettingsBlock>
          <SettingsBlock
            id="payments"
            title="Payments and delivery"
            description="Paystack pays your share of every sale into your bank account. Your delivery fee goes to you in full."
          >
            <PaymentsSection />
          </SettingsBlock>
        </>
      ) : (
        <ProfileStatusFallback info="your brand settings" />
      )}
    </div>
  );
};

export default Settings;
