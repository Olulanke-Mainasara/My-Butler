// How order lines and refunds are described to customers.

export const LINE_STATUS_LABEL: Record<string, string> = {
  pending: "Preparing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const REFUND_STATUS_LABEL: Record<string, string> = {
  to_approve: "Refund being arranged",
  failed: "Refund being arranged",
  processing: "Refund on its way",
  refunded: "Refunded",
};

/** "2 delivered · 1 shipped": a short summary of an order's lines. */
export function summarizeLineStatuses(lines: { status: string; quantity: number }[]): string {
  const counts = new Map<string, number>();
  for (const line of lines) {
    counts.set(line.status, (counts.get(line.status) ?? 0) + line.quantity);
  }
  return ["pending", "shipped", "delivered", "cancelled"]
    .filter((status) => counts.has(status))
    .map((status) => `${counts.get(status)} ${LINE_STATUS_LABEL[status].toLowerCase()}`)
    .join(" · ");
}
