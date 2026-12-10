"use client";

import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/Shad-UI/button";
import { Input } from "@/components/Shad-UI/input";
import { Textarea } from "@/components/Shad-UI/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/Shad-UI/form";
import { Icons } from "@/components/Custom-UI/icons";
import {
  NIGERIAN_STATES,
  shippingAddressSchema,
  type ShippingAddress,
} from "@/lib/checkout";
import { startCheckout } from "@/lib/mutations";
import { convertRawPriceToReadablePrice } from "@/lib/utils";

const selectClassName =
  "flex h-10 w-full rounded-md border border-neutral-600 bg-transparent px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-neutral-950 dark:focus-visible:ring-neutral-300";

const formatStartedAt = (iso: string) =>
  new Date(iso).toLocaleString("en-NG", {
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
  });

/**
 * Delivery details, totals and the Pay button. The totals here are for
 * show: the server prices the order again from the cart.
 */
export function CheckoutPanel({
  subtotal,
  delivery,
  blockedBrands,
  unavailableCount,
  hasPayableItems,
  unfinishedOrderStartedAt,
  defaultName,
  defaultPhone,
}: {
  subtotal: number;
  delivery: number;
  /** Brands in the cart that aren't taking orders yet. */
  blockedBrands: string[];
  /** Cart rows whose product is no longer available. */
  unavailableCount: number;
  hasPayableItems: boolean;
  unfinishedOrderStartedAt: string | null;
  defaultName: string;
  defaultPhone: string;
}) {
  const searchParams = useSearchParams();
  const paymentIncomplete = searchParams.get("payment") === "incomplete";

  const form = useForm<ShippingAddress>({
    resolver: zodResolver(shippingAddressSchema),
    defaultValues: {
      fullName: defaultName,
      phone: defaultPhone,
      street: "",
      city: "",
      state: undefined,
      notes: "",
    },
  });

  const pay = useMutation({
    mutationFn: startCheckout,
    onSuccess: ({ url, redirect }) => {
      // Stays pending while the browser leaves, so Pay can't be pressed twice.
      window.location.assign(url ?? redirect ?? "/cart");
    },
  });

  const busy = pay.isPending || pay.isSuccess;
  const blocked =
    unavailableCount > 0
      ? "Remove the items that are no longer available to continue."
      : blockedBrands.length > 0
      ? `${blockedBrands.join(", ")} ${blockedBrands.length === 1 ? "isn't" : "aren't"} taking orders yet. Remove their items to continue.`
      : null;

  return (
    <aside className="h-fit shrink-0 space-y-6 rounded-xl border p-6 xl:w-96">
      {paymentIncomplete && (
        <p className="rounded-md border border-amber-600 px-4 py-3 text-sm">
          Payment wasn&apos;t completed. Your cart is still here.
        </p>
      )}
      {unfinishedOrderStartedAt && !paymentIncomplete && (
        <p className="rounded-md border border-neutral-600 px-4 py-3 text-sm">
          You started paying for these on {formatStartedAt(unfinishedOrderStartedAt)} but
          didn&apos;t finish.
        </p>
      )}

      <Form {...form}>
        <form
          className="space-y-4"
          onSubmit={form.handleSubmit((address) => pay.mutate(address))}
        >
          <h2 className="text-lg font-medium">Delivery details</h2>

          <FormField
            control={form.control}
            name="fullName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Full name</FormLabel>
                <FormControl>
                  <Input autoComplete="name" {...field} disabled={busy} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Phone</FormLabel>
                <FormControl>
                  <Input type="tel" autoComplete="tel" {...field} disabled={busy} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="street"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Street address</FormLabel>
                <FormControl>
                  <Input autoComplete="street-address" {...field} disabled={busy} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="city"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>City</FormLabel>
                  <FormControl>
                    <Input autoComplete="address-level2" {...field} disabled={busy} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="state"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>State</FormLabel>
                  <FormControl>
                    <select
                      {...field}
                      value={field.value ?? ""}
                      className={selectClassName}
                      disabled={busy}
                    >
                      <option value="" disabled>
                        Choose
                      </option>
                      {NIGERIAN_STATES.map((state) => (
                        <option key={state} value={state}>
                          {state}
                        </option>
                      ))}
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="notes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Delivery notes (optional)</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Landmarks, gate codes, best time to call"
                    className="min-h-20"
                    {...field}
                    disabled={busy}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <dl className="space-y-2 border-t pt-4">
            <div className="flex justify-between">
              <dt className="opacity-70">Subtotal</dt>
              <dd>{convertRawPriceToReadablePrice(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="opacity-70">Delivery</dt>
              <dd>{convertRawPriceToReadablePrice(delivery)}</dd>
            </div>
            <div className="flex justify-between text-lg font-medium">
              <dt>Total</dt>
              <dd>{convertRawPriceToReadablePrice(subtotal + delivery)}</dd>
            </div>
          </dl>

          {(pay.error || blocked) && (
            <p role="alert" className="text-sm text-red-600">
              {pay.error?.message ?? blocked}
            </p>
          )}

          <Button
            type="submit"
            className="w-full py-6 text-lg"
            disabled={busy || !!blocked || !hasPayableItems}
          >
            {busy ? (
              <span className="flex items-center gap-2">
                <Icons.spinner className="animate-spin" />
                Opening Paystack
              </span>
            ) : (
              "Pay with Paystack"
            )}
          </Button>
        </form>
      </Form>
    </aside>
  );
}
