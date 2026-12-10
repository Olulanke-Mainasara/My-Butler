"use client";

import React from "react";
import { useProfileStatus } from "@/components/Providers/AllProviders";
import { Icons } from "@/components/Custom-UI/icons";
import { Button } from "@/components/Shad-UI/button";
import { LoginPlaceholder } from "./LoginPlaceholder";

/**
 * Rendered in place of account-only content while the profile it needs
 * isn't there. The login prompt only appears once we know the visitor is
 * signed out; before, signed-in users saw it flash on every page load while
 * their session and profile were still loading.
 */
export function ProfileStatusFallback({
  info,
  close,
}: {
  /** What the login prompt says you need to log in to view. */
  info: string;
  close?: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const status = useProfileStatus();

  if (status === "loading") {
    return (
      <div className="flex h-full min-h-40 items-center justify-center">
        <Icons.spinner className="h-6 w-6 animate-spin opacity-60" />
      </div>
    );
  }

  if (status === "signed-out") {
    return <LoginPlaceholder info={info} close={close} />;
  }

  // Signed in, but the profile this needs isn't available: it failed to
  // load, or this account has a different role (a brand on a customer page).
  return (
    <div className="flex h-full min-h-40 flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="max-w-sm opacity-70">
        {status === "unavailable"
          ? "We couldn't load your profile. Try reloading the page."
          : "This is only available on customer accounts."}
      </p>
      {status === "unavailable" && (
        <Button variant="outline" onClick={() => window.location.reload()}>
          Reload
        </Button>
      )}
    </div>
  );
}
