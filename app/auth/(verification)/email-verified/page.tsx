"use client";

import React from "react";
import { Button } from "@/components/Shad-UI/button";
import { Link } from "next-view-transitions";
import { useAuth, useAuthReady } from "@/components/Providers/AllProviders";
import AuthSplitLayout, {
  AuthHeading,
} from "@/components/Custom-UI/Auth/AuthSplitLayout";
import VerifiedImage from "@/public/Photos/auth/email-verified.jpg";

// /auth/confirm sends customers here after signing them in. Without a
// session (e.g. someone opening the page directly), it says so instead of
// showing a blank email address.
const Verification = () => {
  const userSession = useAuth();
  const authReady = useAuthReady();

  return (
    <AuthSplitLayout
      image={VerifiedImage}
      imageAlt="A smiling couple in matching magenta aso-oke at a celebration"
    >
      <div className="flex flex-col gap-6">
        <AuthHeading
          title="You're in"
          description={
            userSession?.email ? (
              <>
                <span className="font-medium text-neutral-900 dark:text-neutral-100">
                  {userSession.email}
                </span>{" "}
                is confirmed and you&apos;re logged in. You can close the other
                tab and start exploring from here.
              </>
            ) : (
              <>
                Your email is confirmed.
                {authReady && " Log in to get started."}
              </>
            )
          }
        />

        {/* Waits for the session so signed-in users don't see "Log in" flash. */}
        {authReady && (
          <Button size="lg" className="w-fit" asChild>
            {userSession ? (
              <Link href="/">Start exploring</Link>
            ) : (
              <Link href="/auth/login">Log in</Link>
            )}
          </Button>
        )}
      </div>
    </AuthSplitLayout>
  );
};

export default Verification;
