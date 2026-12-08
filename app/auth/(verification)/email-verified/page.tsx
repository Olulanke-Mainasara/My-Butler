"use client";

import React from "react";
import { Button } from "@/components/Shad-UI/button";
import { Link } from "next-view-transitions";
import { MailCheck } from "lucide-react";
import { useAuth, useAuthReady } from "@/components/Providers/AllProviders";

// /auth/confirm sends customers here after signing them in. Without a
// session (e.g. someone opening the page directly), it says so instead of
// showing a blank email address.
const Verification = () => {
  const userSession = useAuth();
  const authReady = useAuthReady();

  return (
    <div className="h-screen flex items-center justify-center px-4">
      <div className="space-y-4 border border-darkBackground dark:border-lightBackground p-4 rounded-lg dark:text-white text-center">
        <div className="flex flex-col items-center gap-3">
          <MailCheck
            size={70}
            className="text-brandLight dark:text-brandDark"
          />
          <h1 className="text-4xl">Email verified</h1>
        </div>

        <div className="flex flex-col items-center">
          {userSession?.email ? (
            <>
              <p>
                Your email{" "}
                <span className="font-bold text-brandLight dark:text-brandDark">
                  {userSession.email}
                </span>{" "}
                has been verified, and you&apos;re logged in.
              </p>
              <p className="max-w-md">
                You can close the other tab and start exploring from here.
              </p>
            </>
          ) : (
            <p className="max-w-md">
              Your email has been verified.
              {authReady && " Log in to get started."}
            </p>
          )}
        </div>

        {/* Waits for the session so signed-in users don't see "Log in" flash. */}
        {authReady && (
          <Button size={"lg"} asChild>
            {userSession ? (
              <Link href={"/"}>Start exploring</Link>
            ) : (
              <Link href={"/auth/login"}>Log in</Link>
            )}
          </Button>
        )}
      </div>
    </div>
  );
};

export default Verification;
