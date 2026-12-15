import { Pill } from "@/components/Custom-UI/Dashboard/kit";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * An order's state for the admin. Pending orders older than a day are
 * shown as not completed (a display rule only; nothing changes the status).
 */
export function OrderStatusPill({
  order,
  now,
}: {
  order: { status: string; created_at: string; review_reason: string | null; reviewed_at: string | null };
  now: number;
}) {
  if (order.review_reason && !order.reviewed_at) return <Pill tone="bad">Needs review</Pill>;
  if (order.status === "paid") return <Pill tone="good">Paid</Pill>;
  if (order.status === "pending")
    return now - new Date(order.created_at).getTime() > DAY_MS ? (
      <Pill>Not completed</Pill>
    ) : (
      <Pill tone="warn">At checkout</Pill>
    );
  if (order.status === "abandoned") return <Pill>Abandoned</Pill>;
  return <Pill>{order.status.charAt(0).toUpperCase() + order.status.slice(1)}</Pill>;
}
