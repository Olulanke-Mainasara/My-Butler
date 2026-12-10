"use client";

import { Suspense } from "react";
import { useCustomerProfile } from "@/components/Providers/UserProvider";
import { useProfileStatus } from "@/components/Providers/AllProviders";
import { ProfileStatusFallback } from "@/components/Custom-UI/Placeholders/ProfileStatusFallback";
import { Icons } from "@/components/Custom-UI/icons";
import { CheckoutWizard } from "./checkout-wizard";

function Loading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center gap-2 text-neutral-500">
      <Icons.spinner className="size-5 animate-spin" /> Loading checkout
    </div>
  );
}

export default function CheckoutPage() {
  const customerProfile = useCustomerProfile();
  const profileStatus = useProfileStatus();

  return (
    <div className="px-4 pt-24 pb-16 md:px-5">
      {customerProfile ? (
        <Suspense fallback={<Loading />}>
          <CheckoutWizard />
        </Suspense>
      ) : profileStatus === "loading" ? (
        <Loading />
      ) : (
        <ProfileStatusFallback info="checkout" />
      )}
    </div>
  );
}
