"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "next-view-transitions";
import { ArrowLeft, ArrowRight, Lock, Pencil } from "lucide-react";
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
import CartItemCard from "@/components/Custom-UI/Cards/CartItemCard";
import { useCustomerProfile } from "@/components/Providers/UserProvider";
import { useCartSummary } from "@/hooks/use-cart-summary";
import { getUnfinishedOrder } from "@/lib/data/fetches";
import {
  NIGERIAN_STATES,
  shippingAddressSchema,
  type ShippingAddress,
} from "@/lib/commerce/checkout";
import { startCheckout } from "@/lib/data/mutations";
import { convertRawPriceToReadablePrice } from "@/lib/utils";
import { StepIndicator, type CheckoutStep } from "./step-indicator";
import { DeliveryCard } from "./delivery-card";
import { OrderSummary } from "./order-summary";

// Delivery details live in sessionStorage so a customer who backs out of
// Paystack comes back to a filled-in checkout, not an empty form.
const STORAGE_KEY = "drape-checkout-delivery";

const selectClassName =
  "flex h-10 w-full rounded-md border border-neutral-300 bg-transparent px-3 py-2 transition-[border-color,box-shadow] duration-150 hover:border-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:bg-black dark:hover:border-neutral-600 dark:focus-visible:ring-neutral-300";

const formatStartedAt = (iso: string) =>
  new Date(iso).toLocaleString("en-NG", {
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
  });

function readSavedDelivery(): Partial<ShippingAddress> | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<ShippingAddress>) : null;
  } catch {
    return null;
  }
}

// Steps slide in the direction of travel: forward from the right, back
// from the left.
const stepMotion = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 24 }),
  center: { opacity: 1, x: 0 },
  exit: (dir: number) => ({ opacity: 0, x: dir * -24 }),
};

export function CheckoutWizard() {
  const customerProfile = useCustomerProfile();
  const summary = useCartSummary();
  const paymentIncomplete = useSearchParams().get("payment") === "incomplete";

  // Checkout only renders once the customer's profile has loaded in the
  // browser, so sessionStorage can be read while the state is created.
  // After a trip to Paystack that didn't finish, go straight back to the
  // payment step.
  const [saved] = useState(readSavedDelivery);
  const [step, setStepState] = useState<CheckoutStep>(() =>
    paymentIncomplete && saved && shippingAddressSchema.safeParse(saved).success ? 3 : 1,
  );
  const [direction, setDirection] = useState(1);
  const setStep = (next: CheckoutStep) => {
    setDirection(next > step ? 1 : -1);
    setStepState(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const { data: unfinishedOrder } = useQuery(
    getUnfinishedOrder(customerProfile?.id ?? ""),
    { enabled: !!customerProfile?.id },
  );

  const form = useForm<ShippingAddress>({
    resolver: zodResolver(shippingAddressSchema),
    defaultValues: {
      fullName: customerProfile?.display_name ?? "",
      phone: customerProfile?.phone_no ?? "",
      street: "",
      city: "",
      state: undefined,
      notes: "",
      ...saved,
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

  const toReview = form.handleSubmit((address) => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(address));
    setStep(2);
  });

  if (!summary.isLoading && summary.isEmpty) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center py-20 text-center animate-rise-in">
        <h1 className="text-4xl font-semibold tracking-tight">Nothing to check out</h1>
        <p className="mt-3 text-neutral-500">
          Your cart is empty. Add a few pieces and come back.
        </p>
        <Button className="mt-6" asChild>
          <Link href="/shop">Browse the shop</Link>
        </Button>
      </div>
    );
  }

  const address = form.getValues();
  const total = summary.total;

  return (
    <div className="mx-auto max-w-5xl">
      <Link
        href="/cart"
        className="group inline-flex items-center gap-1.5 text-sm text-neutral-500 transition-colors hover:text-current"
      >
        <ArrowLeft className="size-4 transition-transform duration-200 ease-out group-hover:-translate-x-0.5" />
        Back to cart
      </Link>

      <div className="mt-6">
        <StepIndicator current={step} onSelect={setStep} />
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 overflow-x-clip">
          <AnimatePresence mode="wait" custom={direction} initial={false}>
            <motion.div
              key={step}
              custom={direction}
              variants={stepMotion}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            >
              {step === 1 && (
                <div>
                  <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
                    Delivery details
                  </h1>
                  <p className="mt-2 text-neutral-500">
                    Each brand ships its pieces to this address.
                  </p>

                  <Form {...form}>
                    <form id="delivery-form" className="mt-8 space-y-5" onSubmit={toReview}>
                      <div className="grid gap-5 sm:grid-cols-2">
                        <FormField
                          control={form.control}
                          name="fullName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Full name</FormLabel>
                              <FormControl>
                                <Input autoComplete="name" placeholder="Ada Okafor" {...field} />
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
                                <Input
                                  type="tel"
                                  autoComplete="tel"
                                  placeholder="+234 801 234 5678"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <FormField
                        control={form.control}
                        name="street"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Street address</FormLabel>
                            <FormControl>
                              <Input
                                autoComplete="street-address"
                                placeholder="12 Admiralty Way, Lekki Phase 1"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="grid gap-5 sm:grid-cols-[1fr_14rem]">
                        <FormField
                          control={form.control}
                          name="city"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>City</FormLabel>
                              <FormControl>
                                <Input autoComplete="address-level2" placeholder="Lagos" {...field} />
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
                                  autoComplete="address-level1"
                                  className={selectClassName}
                                >
                                  <option value="" disabled>
                                    Choose a state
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
                                className="min-h-24"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </form>
                  </Form>
                </div>
              )}

              {step === 2 && (
                <div>
                  <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
                    Review your order
                  </h1>
                  <p className="mt-2 text-neutral-500">
                    Check your pieces and where they&apos;re going.
                  </p>

                  <div className="mt-8 space-y-4">
                    {summary.payable.map((group) => (
                      <section key={group.brandId} className="rounded-2xl border p-5">
                        <header className="mb-4 flex items-baseline justify-between gap-4">
                          <h2 className="text-lg font-semibold">{group.brandName}</h2>
                          <span className="text-sm text-neutral-500">
                            Delivery{" "}
                            {group.delivery === "free"
                              ? "free"
                              : convertRawPriceToReadablePrice(group.delivery)}
                          </span>
                        </header>
                        <div className="divide-y">
                          {group.lines.map((line) => (
                            <CartItemCard
                              key={line.cartItem.id}
                              cartItem={line.cartItem}
                              product={line.product}
                              variant={line.variant}
                              readOnly
                            />
                          ))}
                        </div>
                      </section>
                    ))}

                    <DeliveryCard
                      address={address}
                      action={
                        <button
                          type="button"
                          onClick={() => setStep(1)}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/25 px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 hover:border-white hover:bg-white hover:text-black"
                        >
                          <Pencil className="size-3" /> Edit
                        </button>
                      }
                    />
                  </div>
                </div>
              )}

              {step === 3 && (
                <div>
                  <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Payment</h1>
                  <p className="mt-2 text-neutral-500">
                    You&apos;ll pay on Paystack&apos;s secure page, then come straight back here.
                  </p>

                  <div className="mt-8 space-y-4">
                    {paymentIncomplete && (
                      <p
                        role="status"
                        className="rounded-xl border border-amber-500/40 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:bg-amber-950/30 dark:text-amber-100"
                      >
                        Your payment didn&apos;t go through, so nothing was charged. You can try
                        again below.
                      </p>
                    )}
                    {unfinishedOrder && !paymentIncomplete && (
                      <p className="rounded-xl border px-4 py-3 text-sm">
                        You started paying for these on{" "}
                        {formatStartedAt(unfinishedOrder.created_at)} but didn&apos;t finish.
                      </p>
                    )}

                    <div className="rounded-2xl border p-6">
                      <p className="text-sm text-neutral-500">Amount to pay</p>
                      <p className="mt-1 font-display text-5xl font-semibold tracking-tight tabular-nums">
                        {convertRawPriceToReadablePrice(total)}
                      </p>
                      <ul className="mt-6 space-y-2 text-sm text-neutral-600 dark:text-neutral-400">
                        <li>Pay by card, bank transfer or USSD.</li>
                        <li>Each brand is paid its share, and ships its own pieces.</li>
                        <li>You&apos;ll get an order page to follow every delivery.</li>
                      </ul>
                      <p className="mt-6 flex items-center gap-2 text-xs text-neutral-500">
                        <Lock className="size-3.5" />
                        Card details go straight to Paystack and never reach Drape.
                      </p>
                    </div>

                    {pay.error && (
                      <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                        {pay.error.message}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex h-fit flex-col gap-4 lg:sticky lg:top-24">
          <OrderSummary
            itemCount={summary.itemCount}
            subtotal={summary.subtotal}
            delivery={summary.delivery}
            total={total}
            isLoading={summary.isLoading}
          />

          {/* Each step's action sits with the total: under the summary on
              desktop, above it on mobile so it follows on from the step. */}
          <div className="order-first space-y-3 lg:order-0">
            {summary.blockedReason ? (
              <>
                <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                  {summary.blockedReason}
                </p>
                <Button size="lg" className="h-12 w-full" asChild>
                  <Link href="/cart">Back to cart</Link>
                </Button>
              </>
            ) : step === 1 ? (
              <Button
                type="submit"
                form="delivery-form"
                size="lg"
                className="group h-12 w-full text-base"
              >
                Review order
                <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
              </Button>
            ) : step === 2 ? (
              <>
                <Button
                  size="lg"
                  className="group h-12 w-full text-base"
                  onClick={() => setStep(3)}
                  disabled={summary.isLoading || !summary.canCheckout}
                >
                  Continue to payment
                  <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
                </Button>
                <BackLink onClick={() => setStep(1)}>Back to delivery</BackLink>
              </>
            ) : (
              <>
                <Button
                  size="lg"
                  className="h-12 w-full text-base"
                  disabled={busy || !summary.canCheckout}
                  onClick={() => pay.mutate(form.getValues())}
                >
                  {busy ? (
                    <span className="flex items-center gap-2">
                      <Icons.spinner className="animate-spin" />
                      Opening Paystack
                    </span>
                  ) : (
                    `Pay ${convertRawPriceToReadablePrice(total)}`
                  )}
                </Button>
                <BackLink onClick={() => setStep(2)} disabled={busy}>
                  Back to review
                </BackLink>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function BackLink({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="group flex w-full items-center justify-center gap-1.5 text-sm text-neutral-500 transition-colors hover:text-current disabled:opacity-50"
    >
      <ArrowLeft className="size-4 transition-transform duration-200 ease-out group-hover:-translate-x-0.5" />
      {children}
    </button>
  );
}
