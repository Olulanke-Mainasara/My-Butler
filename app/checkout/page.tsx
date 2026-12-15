"use client";

import { Suspense } from "react";
import { useCustomerProfile } from "@/components/Providers/UserProvider";
import { useProfileStatus } from "@/components/Providers/AllProviders";
import { ProfileStatusFallback } from "@/components/Custom-UI/Placeholders/ProfileStatusFallback";
import { CheckoutWizard } from "./checkout-wizard";
import { CheckoutSkeleton } from "./checkout-skeleton";

export default function CheckoutPage() {
  const customerProfile = useCustomerProfile();
  const profileStatus = useProfileStatus();

  return (
    <div className="px-4 pt-24 pb-16 md:px-5">
      {customerProfile ? (
        <Suspense fallback={<CheckoutSkeleton />}>
          <CheckoutWizard />
        </Suspense>
      ) : profileStatus === "loading" ? (
        <CheckoutSkeleton />
      ) : (
        <ProfileStatusFallback info="checkout" />
      )}
    </div>
  );
}
