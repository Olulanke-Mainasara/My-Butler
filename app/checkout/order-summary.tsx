import { convertRawPriceToReadablePrice } from "@/lib/utils";

/** Totals beside checkout and the cart. The server prices the order again. */
export function OrderSummary({
  itemCount,
  subtotal,
  delivery,
  total,
  isLoading = false,
  note = "Paystack confirms the final amount before you pay.",
}: {
  itemCount: number;
  subtotal: number;
  delivery: number;
  total: number;
  isLoading?: boolean;
  note?: string;
}) {
  return (
    <aside className="rounded-2xl border p-6">
      <h2 className="text-base font-semibold">
        Order{" "}
        <span className="font-normal text-neutral-500">
          ({itemCount} {itemCount === 1 ? "item" : "items"})
        </span>
      </h2>
      <dl
        className={`mt-4 space-y-2 text-sm transition-opacity duration-200 ${isLoading ? "opacity-40" : ""}`}
      >
        <div className="flex justify-between">
          <dt className="text-neutral-500">Subtotal</dt>
          <dd className="tabular-nums">{convertRawPriceToReadablePrice(subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-neutral-500">Delivery</dt>
          <dd className="tabular-nums">
            {delivery === 0 ? "Free" : convertRawPriceToReadablePrice(delivery)}
          </dd>
        </div>
      </dl>
      <div className="mt-4 flex items-baseline justify-between border-t pt-4">
        <span className="font-semibold">Total</span>
        <span className="font-display text-2xl font-semibold tabular-nums">
          {convertRawPriceToReadablePrice(total)}
        </span>
      </div>
      {note && <p className="mt-3 text-xs text-neutral-500">{note}</p>}
    </aside>
  );
}
