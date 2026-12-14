"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/Shad-UI/button";
import { Input } from "@/components/Shad-UI/input";
import { Icons } from "@/components/Custom-UI/icons";
import { supabase } from "@/lib/supabase/client";
import { resendSignupConfirmation } from "@/lib/data/mutations";
import { getAuthErrorMessage } from "@/lib/auth/errors";

/**
 * Sends a fresh signup confirmation email. Without this, an expired or lost
 * confirmation link was a dead end: logging in only says the email isn't
 * confirmed.
 *
 * Deliberately not a <form>: it's rendered inside the login form, and a
 * nested form is invalid HTML whose submit would also submit the login.
 */
export function ResendConfirmationForm({
  defaultEmail = "",
}: {
  defaultEmail?: string;
}) {
  const [email, setEmail] = useState(defaultEmail);
  const [sending, setSending] = useState(false);

  const send = async () => {
    if (!email.trim() || sending) return;

    setSending(true);
    const { error } = await resendSignupConfirmation(supabase, email.trim());
    setSending(false);

    if (error) {
      toast.error(getAuthErrorMessage(error));
      return;
    }

    toast.success("Confirmation email sent. Check your inbox.");
  };

  return (
    <div className="flex w-full max-w-sm flex-col gap-2 sm:flex-row">
      <Input
        type="email"
        placeholder="you@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        onKeyDown={(e) => {
          // Enter would otherwise submit whatever form this sits inside.
          if (e.key === "Enter") {
            e.preventDefault();
            send();
          }
        }}
        disabled={sending}
        aria-label="Email address"
      />
      <Button
        type="button"
        variant="outline"
        onClick={send}
        disabled={sending || !email.trim()}
      >
        {sending && <Icons.spinner className="h-4 w-4 animate-spin" />}
        Resend email
      </Button>
    </div>
  );
}
