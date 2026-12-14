"use client";

import React, { use } from "react";
import { Button } from "@/components/Shad-UI/button";
import { Link } from "next-view-transitions";
import { useAuth } from "@/components/Providers/AllProviders";
import { ROLE_BRAND, getUserRole } from "@/lib/auth/roles";
import { ResendConfirmationForm } from "@/components/Custom-UI/ResendConfirmationForm";
import AuthSplitLayout, {
  AuthHeading,
} from "@/components/Custom-UI/Auth/AuthSplitLayout";
import VerifyImage from "@/public/Photos/auth/verify-email.jpg";

function ResendSection() {
  return (
    <div className="flex flex-col gap-2 border-t border-neutral-200 pt-6 dark:border-neutral-800">
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        Didn&apos;t get it? Check your spam folder, or send a new link.
      </p>
      <ResendConfirmationForm />
    </div>
  );
}

function BackToDrape() {
  return (
    <Button size="lg" variant="outline" className="w-fit" asChild>
      <Link href="/">Back to Drape</Link>
    </Button>
  );
}

const VerifyEmail = ({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) => {
  const { account, error } = use(searchParams);
  const userSession = useAuth();
  // Right after signup there's no session (it only exists once the email is
  // confirmed), so the signup form says which account type this was.
  const isBrandSignup =
    account === "brand" || getUserRole(userSession) === ROLE_BRAND;
  // Set by /auth/confirm when a confirmation link was expired or used.
  const linkFailed = typeof error === "string";

  return (
    <AuthSplitLayout
      image={VerifyImage}
      imageAlt="A smiling woman in a strapless sunburst-print dress"
    >
      <div className="flex flex-col gap-6">
        {linkFailed ? (
          <>
            <AuthHeading
              title="This link has expired"
              description="Confirmation links only work once and expire after a while. Enter your email and we'll send you a fresh one."
            />
            <ResendConfirmationForm />
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Already confirmed?{" "}
              <Link href="/auth/login" className="underline underline-offset-4">
                Log in
              </Link>
            </p>
          </>
        ) : userSession?.confirmed_at ? (
          <>
            <AuthHeading
              title="Your email is verified"
              description={
                <>
                  <span className="font-medium text-neutral-900 dark:text-neutral-100">
                    {userSession.email}
                  </span>{" "}
                  is confirmed. You can close this tab or carry on here.
                </>
              }
            />
            <Button size="lg" className="w-fit" asChild>
              <Link href="/">Start exploring</Link>
            </Button>
          </>
        ) : isBrandSignup ? (
          <>
            <AuthHeading
              title="Application received"
              description="Thanks for applying to sell on Drape. First, confirm your email: check your inbox and click the link we sent."
            />
            <p className="text-neutral-600 dark:text-neutral-400">
              Once you&apos;re confirmed, you can set up your products,
              collections, events and stories straight away. Customers will see
              your brand after an admin approves it, and we&apos;ll let you know
              as soon as that happens.
            </p>
            <ResendSection />
            <BackToDrape />
          </>
        ) : (
          <>
            <AuthHeading
              title="Check your email"
              description="We've sent you a link to confirm your email. Click it to finish creating your account."
            />
            <ResendSection />
            <BackToDrape />
          </>
        )}
      </div>
    </AuthSplitLayout>
  );
};

export default VerifyEmail;
