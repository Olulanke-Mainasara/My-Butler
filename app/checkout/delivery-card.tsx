import type { ReactNode } from "react";
import { MapPin, Phone, StickyNote } from "lucide-react";
import type { ShippingAddress } from "@/lib/commerce/checkout";

/**
 * Where the order is going, on the review step: who receives it and the
 * address, then how the brands can reach them.
 */
export function DeliveryCard({
  address,
  action,
}: {
  address: ShippingAddress;
  /** Rendered beside the heading, e.g. an Edit button. */
  action?: ReactNode;
}) {
  return (
    <section
      aria-labelledby="delivery-card-heading"
      className="rounded-2xl bg-neutral-950 p-6 text-white dark:bg-neutral-900"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-neutral-400">Delivering to</p>
          <h2 id="delivery-card-heading" className="mt-1 text-2xl font-semibold tracking-tight">
            {address.fullName}
          </h2>
        </div>
        {action}
      </div>

      <dl className="mt-5 space-y-3 text-sm">
        <div className="flex gap-3">
          <dt className="sr-only">Address</dt>
          <MapPin className="mt-0.5 size-4 shrink-0 text-brandDark" aria-hidden="true" />
          <dd>
            {address.street}
            <br />
            {address.city}, {address.state}
          </dd>
        </div>
        <div className="flex gap-3">
          <dt className="sr-only">Phone</dt>
          <Phone className="mt-0.5 size-4 shrink-0 text-brandDark" aria-hidden="true" />
          <dd>{address.phone}</dd>
        </div>
        {address.notes && (
          <div className="flex gap-3">
            <dt className="sr-only">Delivery notes</dt>
            <StickyNote className="mt-0.5 size-4 shrink-0 text-brandDark" aria-hidden="true" />
            <dd className="text-neutral-300">{address.notes}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}
