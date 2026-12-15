"use client";

import { useState } from "react";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { Users } from "lucide-react";
import UserAvatar from "@/components/Custom-UI/Avatar/UserAvatar";
import {
  EmptyState,
  PageHeader,
  RowsSkeleton,
  SearchField,
  SegmentedTabs,
  inWindow,
  naira,
  shortDate,
} from "@/components/Custom-UI/Dashboard/kit";
import { getAdminOrders, getAllCustomers } from "@/lib/data/fetches";

type Tab = "all" | "buyers" | "new";

export default function AdminCustomersPage() {
  const [tab, setTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [now] = useState(() => Date.now());

  const { data: customers, isLoading } = useQuery(getAllCustomers());
  const { data: orders } = useQuery(getAdminOrders());

  // What each customer has paid for, across every paid order.
  const spend = new Map<string, { orders: number; total: number; last: string }>();
  for (const order of orders ?? []) {
    if (order.status !== "paid") continue;
    const entry = spend.get(order.customer_id) ?? { orders: 0, total: 0, last: order.created_at };
    entry.orders += 1;
    entry.total += Number(order.amount_paid ?? order.total_amount);
    if (order.created_at > entry.last) entry.last = order.created_at;
    spend.set(order.customer_id, entry);
  }

  const all = [...(customers ?? [])].sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""));
  const isNew = (c: { created_at: string | null }) => !!c.created_at && inWindow(c.created_at, 30, "current", now);
  const counts = {
    all: all.length,
    buyers: all.filter((c) => spend.has(c.id)).length,
    new: all.filter(isNew).length,
  };
  const q = search.trim().toLowerCase();
  const shown = all
    .filter((c) => (tab === "buyers" ? spend.has(c.id) : tab === "new" ? isNew(c) : true))
    .filter(
      (c) =>
        !q ||
        c.display_name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.location ?? "").toLowerCase().includes(q),
    );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers."
        aside={
          customers
            ? `${counts.all.toLocaleString("en-NG")} signed up, ${counts.buyers.toLocaleString("en-NG")} have bought something.`
            : null
        }
      />

      {isLoading ? (
        <RowsSkeleton rows={6} />
      ) : all.length === 0 ? (
        <EmptyState icon={Users} title="No customers yet">
          Shoppers who create an account show up here.
        </EmptyState>
      ) : (
        <>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <SegmentedTabs
              label="Customers"
              value={tab}
              onChange={setTab}
              options={[
                { value: "all", label: "All", count: counts.all },
                { value: "buyers", label: "Have bought", count: counts.buyers },
                { value: "new", label: "New this month", count: counts.new },
              ]}
            />
            <SearchField value={search} onChange={setSearch} placeholder="Name, email or city" />
          </div>

          {shown.length === 0 ? (
            <p className="rounded-2xl border border-dashed py-12 text-center text-neutral-500">No customers here.</p>
          ) : (
            <div className="overflow-hidden rounded-2xl border bg-lightSurface dark:bg-darkSurface">
              <table className="w-full text-left">
                <thead className="hidden border-b text-sm text-neutral-500 md:table-header-group">
                  <tr>
                    <th className="py-3 pr-3 pl-5 font-medium">Customer</th>
                    <th className="hidden px-3 py-3 font-medium lg:table-cell">Location</th>
                    <th className="px-3 py-3 text-right font-medium">Orders</th>
                    <th className="px-3 py-3 text-right font-medium">Spent</th>
                    <th className="hidden py-3 pr-5 pl-3 font-medium xl:table-cell">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {shown.map((customer) => {
                    const s = spend.get(customer.id);
                    return (
                      <tr key={customer.id}>
                        <td className="py-3 pr-3 pl-4 md:pl-5">
                          <div className="flex items-center gap-3">
                            <UserAvatar src={customer.profile_picture} name={customer.display_name} size={40} />
                            <div className="min-w-0">
                              <p className="truncate font-medium">{customer.display_name}</p>
                              <p className="truncate text-sm text-neutral-500">
                                {customer.email}
                                {customer.phone_no ? ` · ${customer.phone_no}` : ""}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="hidden px-3 py-3 text-sm lg:table-cell">{customer.location ?? "—"}</td>
                        <td className="px-3 py-3 text-right tabular-nums">{s?.orders ?? 0}</td>
                        <td className="px-3 py-3 text-right tabular-nums">{s ? naira(s.total) : "—"}</td>
                        <td className="hidden py-3 pr-5 pl-3 text-sm text-neutral-500 xl:table-cell">
                          {customer.created_at ? shortDate(customer.created_at) : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
