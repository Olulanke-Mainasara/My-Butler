import { redirect } from "next/navigation";

// The orders list lives in the profile now. /orders keeps working for old
// links and notifications; each order stays at /orders/[id], where Paystack
// sends customers back after paying.
export default function OrdersPage() {
  redirect("/profile/orders");
}
