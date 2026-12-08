"use client";

import React, { use } from "react";
import { Button } from "@/components/Shad-UI/button";
import { Link } from "next-view-transitions";
import { MailCheck, MailPlus, MailX, ClipboardCheck } from "lucide-react";
import { useAuth } from "@/components/Providers/AllProviders";
import { ROLE_BRAND, getUserRole } from "@/lib/roles";
import { ResendConfirmationForm } from "@/components/Custom-UI/ResendConfirmationForm";

const cardClassName =
  "space-y-4 border border-darkBackground dark:border-lightBackground p-4 rounded-lg dark:text-white text-center";

function ResendSection() {
  return (
    <div className="flex flex-col items-center gap-2 pt-2">
      <p className="text-sm opacity-70">
        Didn&apos;t get it? Check your spam folder, or send a new link.
      </p>
      <ResendConfirmationForm />
    </div>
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
    <div className="min-h-screen flex items-center justify-center px-4 py-20">
      {linkFailed ? (
        <div className={cardClassName}>
          <div className="flex flex-col items-center gap-3">
            <MailX size={70} className="text-brandLight dark:text-brandDark" />
            <h1 className="text-4xl">This link has expired</h1>
          </div>

          <div className="flex flex-col items-center">
            <p className="max-w-md">
              Confirmation links only work once and expire after a while.
              Enter your email and we&apos;ll send you a fresh one.
            </p>
          </div>

          <div className="flex justify-center">
            <ResendConfirmationForm />
          </div>

          <p className="text-sm opacity-70">
            Already confirmed?{" "}
            <Link href="/auth/login" className="underline underline-offset-4">
              Log in
            </Link>
          </p>
        </div>
      ) : userSession?.confirmed_at ? (
        <div className={cardClassName}>
          <div className="flex flex-col items-center gap-3">
            <MailCheck
              size={70}
              className="text-brandLight dark:text-brandDark"
            />
            <h1 className="text-4xl">Email verified</h1>
          </div>

          <div className="flex flex-col items-center">
            <p>
              Your email{" "}
              <span className="font-bold text-brandLight dark:text-brandDark">
                {userSession?.email}
              </span>{" "}
              has been verified.
            </p>
            <p className="max-w-md">
              You can return to your previous tab and close this one or go back
              to the home page
            </p>
          </div>

          <Button size={"lg"} asChild>
            <Link href={"/"}>Home</Link>
          </Button>
        </div>
      ) : isBrandSignup ? (
        <div className={cardClassName}>
          <div className="flex flex-col items-center gap-3">
            <ClipboardCheck
              size={70}
              className="text-brandLight dark:text-brandDark"
            />
            <h1 className="text-4xl">Application submitted</h1>
          </div>

          <div className="flex flex-col items-center">
            <p className="max-w-md">
              Thanks for applying to sell on My Butler. First, verify your
              email - check your inbox and click the link we sent.
            </p>
            <p className="max-w-md">
              Once verified, you can start setting up your products,
              collections, events, and articles right away. Your brand won&apos;t
              be visible to customers until an admin reviews and approves it -
              we&apos;ll notify you as soon as a decision is made.
            </p>
          </div>

          <ResendSection />

          <Button size={"lg"} asChild>
            <Link href={"/"}>Home</Link>
          </Button>
        </div>
      ) : (
        <div className={cardClassName}>
          <div className="flex flex-col items-center gap-3">
            <MailPlus
              size={70}
              className="text-brandLight dark:text-brandDark"
            />
            <h1 className="text-4xl">Verify email address</h1>
          </div>

          <div className="flex flex-col items-center">
            <p>A verification email has been sent to your email.</p>
            <p className="max-w-md">
              Please check your email and click the verification link.
            </p>
          </div>

          <ResendSection />

          <Button size={"lg"} asChild>
            <Link href={"/"}>Home</Link>
          </Button>
        </div>
      )}
    </div>
  );
};

export default VerifyEmail;
