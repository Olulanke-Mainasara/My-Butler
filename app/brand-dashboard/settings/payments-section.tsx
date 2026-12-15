"use client";

import React from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery as useTanstackQuery, useQueryClient } from "@tanstack/react-query";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/Shad-UI/button";
import { Input } from "@/components/Shad-UI/input";
import { Skeleton } from "@/components/Shad-UI/skeleton";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/Shad-UI/form";
import { Icons } from "@/components/Custom-UI/icons";
import { useBrandProfile } from "@/components/Providers/UserProvider";
import { getBrandPayout, getPaystackBanks } from "@/lib/data/fetches";
import {
  resolvePayoutAccount,
  savePayoutAccount,
  setBrandDeliveryFee,
} from "@/lib/data/mutations";
import { deliveryFeeSchema, payoutAccountSchema, type PayoutAccount } from "@/lib/forms/schemas";
import { supabase } from "@/lib/supabase/client";
import { cn, convertRawPriceToReadablePrice, invalidateTable } from "@/lib/utils";

const DEFAULT_COMMISSION_RATE = 10;

// Same look as components/Shad-UI/input (and the dashboard's NativeSelect),
// for the native bank picker.
const selectClassName =
  "flex h-10 w-full rounded-md border border-neutral-300 bg-transparent px-3 py-2 ring-offset-white transition-[border-color,box-shadow] duration-150 hover:border-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:hover:border-neutral-600 dark:ring-offset-neutral-950 dark:focus-visible:ring-neutral-300 [&>option]:bg-lightSurface dark:[&>option]:bg-darkSurface";

export function PaymentsSection() {
  const brand = useBrandProfile();
  const [changing, setChanging] = React.useState(false);

  const { data: payout, isLoading } = useQuery(getBrandPayout(brand?.id ?? ""), {
    enabled: !!brand?.id,
  });

  if (!brand) return null;

  const rate = payout?.commission_rate ?? DEFAULT_COMMISSION_RATE;

  return (
    <div className="flex max-w-2xl flex-col gap-10">
      <section className="flex flex-col gap-4">
        <div>
          <h4 className="text-lg font-medium">Bank account</h4>
          <p className="text-sm opacity-70">
            Your share of every sale is paid here by Paystack.
          </p>
        </div>

        {!brand.payouts_ready && !isLoading && (
          <p className="rounded-md border border-amber-600 px-4 py-3 text-sm">
            Customers can&apos;t buy from you until you connect a bank account.
          </p>
        )}

        {isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : payout && !changing ? (
          <ConnectedAccount
            bankName={payout.bank_name}
            accountLast4={payout.account_number.slice(-4)}
            accountName={payout.account_name}
            onChange={() => setChanging(true)}
          />
        ) : (
          <BankAccountForm
            onSaved={() => setChanging(false)}
            onCancel={payout ? () => setChanging(false) : undefined}
          />
        )}
      </section>

      <DeliveryFeeForm currentFee={brand.delivery_fee} />

      <p className="text-sm opacity-70">
        Drape keeps {Number(rate)}% of each item&apos;s price. Delivery fees go to you in
        full.
      </p>
    </div>
  );
}

function ConnectedAccount({
  bankName,
  accountLast4,
  accountName,
  onChange,
}: {
  bankName: string;
  accountLast4: string;
  accountName: string;
  onChange: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-md border border-neutral-600 px-4 py-3">
      <div className="min-w-0">
        <p className="font-medium">{bankName}</p>
        <p className="truncate text-sm opacity-70">
          •••• {accountLast4} · {accountName}
        </p>
      </div>
      <Button type="button" variant="outline" onClick={onChange}>
        Change
      </Button>
    </div>
  );
}

function BankAccountForm({
  onSaved,
  onCancel,
}: {
  onSaved: () => void;
  onCancel?: () => void;
}) {
  const queryClient = useQueryClient();
  // The account Paystack confirmed, so Save only works for what was checked.
  const [checked, setChecked] = React.useState<(PayoutAccount & { accountName: string }) | null>(
    null,
  );

  const banks = useTanstackQuery({
    queryKey: ["paystack-banks"],
    queryFn: getPaystackBanks,
    staleTime: 60 * 60 * 1000,
  });

  const form = useForm<PayoutAccount>({
    resolver: zodResolver(payoutAccountSchema),
    defaultValues: { bankCode: "", accountNumber: "" },
    mode: "onSubmit",
  });

  const bankCode = useWatch({ control: form.control, name: "bankCode" });
  const accountNumber = useWatch({ control: form.control, name: "accountNumber" });
  const isChecked =
    !!checked && checked.bankCode === bankCode && checked.accountNumber === accountNumber.trim();

  const check = useMutation({
    mutationFn: resolvePayoutAccount,
    onSuccess: ({ accountName }, account) => setChecked({ ...account, accountName }),
    onError: (error: Error) => {
      setChecked(null);
      form.setError("accountNumber", { message: error.message });
    },
  });

  const save = useMutation({
    mutationFn: savePayoutAccount,
    onSuccess: () => {
      toast.success("Bank account saved");
      invalidateTable(queryClient, "brand_payouts");
      invalidateTable(queryClient, "brands");
      onSaved();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const busy = check.isPending || save.isPending;

  return (
    <Form {...form}>
      <form
        className="flex flex-col gap-6"
        onSubmit={form.handleSubmit((account) =>
          isChecked ? save.mutate(account) : check.mutate(account),
        )}
      >
        <FormField
          control={form.control}
          name="bankCode"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Bank</FormLabel>
              <FormControl>
                <select {...field} className={selectClassName} disabled={busy || banks.isLoading}>
                  <option value="" disabled>
                    {banks.isLoading ? "Loading banks…" : "Choose your bank"}
                  </option>
                  {banks.data?.map((bank) => (
                    <option key={bank.code} value={bank.code}>
                      {bank.name}
                    </option>
                  ))}
                </select>
              </FormControl>
              {banks.isError && (
                <p className="text-sm text-red-600">
                  {banks.error.message}{" "}
                  <button type="button" className="underline" onClick={() => banks.refetch()}>
                    Try again
                  </button>
                </p>
              )}
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="accountNumber"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Account number</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={10}
                  placeholder="10 digits"
                  disabled={busy}
                />
              </FormControl>
              <FormDescription>
                The account must be in your business&apos;s name.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {isChecked && (
          <p className="rounded-md border border-neutral-600 px-4 py-3 text-sm">
            <span className="opacity-70">Account name: </span>
            <span className="font-medium">{checked.accountName}</span>
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={busy} className="min-w-40">
            {busy ? (
              <span className="flex items-center gap-2">
                <Icons.spinner className="animate-spin" />
                {save.isPending ? "Saving" : "Checking"}
              </span>
            ) : isChecked ? (
              "Save bank account"
            ) : (
              "Check account"
            )}
          </Button>
          {onCancel && (
            <Button type="button" variant="ghost" onClick={onCancel} disabled={busy}>
              Cancel
            </Button>
          )}
        </div>
      </form>
    </Form>
  );
}

type DeliveryFeeValues = z.input<typeof deliveryFeeSchema>;

function DeliveryFeeForm({ currentFee }: { currentFee: number }) {
  const queryClient = useQueryClient();

  const form = useForm<DeliveryFeeValues, unknown, z.output<typeof deliveryFeeSchema>>({
    resolver: zodResolver(deliveryFeeSchema),
    defaultValues: { fee: currentFee },
  });

  const save = useMutation({
    mutationFn: (fee: number) => setBrandDeliveryFee(supabase, fee),
    onSuccess: () => {
      toast.success("Delivery fee saved");
      invalidateTable(queryClient, "brands");
    },
    onError: (error: Error) =>
      toast.error(
        error.message === "INVALID_FEE"
          ? "Enter a fee between ₦0 and ₦100,000."
          : "Couldn't save the delivery fee. Try again.",
      ),
  });

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h4 className="text-lg font-medium">Delivery fee</h4>
        <p className="text-sm opacity-70">
          Charged once per order for everything you send in it, and ₦0 when every item you
          send has free shipping. Now {convertRawPriceToReadablePrice(currentFee)}.
        </p>
      </div>

      <Form {...form}>
        <form
          className="flex items-start gap-3"
          onSubmit={form.handleSubmit(({ fee }) => save.mutate(fee))}
        >
          <FormField
            control={form.control}
            name="fee"
            render={({ field }) => (
              <FormItem className="w-48">
                <FormLabel className="sr-only">Delivery fee in naira</FormLabel>
                <FormControl>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 opacity-70">
                      ₦
                    </span>
                    <Input
                      {...field}
                      value={field.value as number | string}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={100000}
                      step="0.01"
                      className={cn("pl-7")}
                      disabled={save.isPending}
                    />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" variant="outline" disabled={save.isPending}>
            {save.isPending ? <Icons.spinner className="animate-spin" /> : "Save"}
          </Button>
        </form>
      </Form>
    </section>
  );
}
