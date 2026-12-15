import { ArrowLeft } from "lucide-react";
import { Link } from "next-view-transitions";
import { StepIndicator } from "./step-indicator";

const BLOCK = "animate-pulse bg-neutral-200 dark:bg-neutral-900";

/** A form field's label and box. */
function Field({ className = "" }: { className?: string }) {
  return (
    <div className={`space-y-2 ${className}`}>
      <div className={`h-4 w-24 rounded ${BLOCK}`} />
      <div className={`h-10 rounded-md ${BLOCK}`} />
    </div>
  );
}

/**
 * Checkout while the customer's profile and cart load, laid out like its
 * first step. What doesn't depend on them (the way back, the steps, the
 * heading) is real; the address fields, the order summary and the button
 * are placeholders.
 */
export function CheckoutSkeleton() {
  return (
    <div className="mx-auto max-w-5xl" role="status" aria-label="Loading checkout">
      <Link
        href="/cart"
        className="group inline-flex items-center gap-1.5 text-sm text-neutral-500 transition-colors hover:text-current"
      >
        <ArrowLeft className="size-4 transition-[transform,translate] duration-200 ease-out group-hover:-translate-x-0.5" />
        Back to cart
      </Link>

      <div className="mt-6">
        <StepIndicator current={1} onSelect={() => {}} />
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Delivery details</h1>
          <p className="mt-2 text-neutral-500">Each brand ships its pieces to this address.</p>

          <div className="mt-8 space-y-5" aria-hidden="true">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field />
              <Field />
            </div>
            <Field />
            <div className="grid gap-5 sm:grid-cols-[1fr_14rem]">
              <Field />
              <Field />
            </div>
            <div className="space-y-2">
              <div className={`h-4 w-32 rounded ${BLOCK}`} />
              <div className={`h-24 rounded-md ${BLOCK}`} />
            </div>
          </div>
        </div>

        <div className="flex h-fit flex-col gap-4" aria-hidden="true">
          <div className="rounded-2xl border p-6">
            <div className={`h-5 w-28 rounded ${BLOCK}`} />
            <div className="mt-5 space-y-3">
              <div className="flex justify-between">
                <div className={`h-4 w-16 rounded ${BLOCK}`} />
                <div className={`h-4 w-20 rounded ${BLOCK}`} />
              </div>
              <div className="flex justify-between">
                <div className={`h-4 w-16 rounded ${BLOCK}`} />
                <div className={`h-4 w-14 rounded ${BLOCK}`} />
              </div>
            </div>
            <div className="mt-4 flex items-baseline justify-between border-t pt-4">
              <div className={`h-5 w-12 rounded ${BLOCK}`} />
              <div className={`h-7 w-28 rounded ${BLOCK}`} />
            </div>
          </div>
          <div className={`order-first h-12 rounded-full lg:order-0 ${BLOCK}`} />
        </div>
      </div>
    </div>
  );
}
