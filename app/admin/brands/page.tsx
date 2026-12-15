"use client";

import { Suspense, useMemo, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { toast } from "sonner";
import { Check, ExternalLink, Landmark, MapPin, Percent, Phone, Store, X } from "lucide-react";
import UserAvatar from "@/components/Custom-UI/Avatar/UserAvatar";
import { Button } from "@/components/Shad-UI/button";
import { Input } from "@/components/Shad-UI/input";
import { Sheet, SheetContent } from "@/components/Shad-UI/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/Shad-UI/alert-dialog";
import {
  EmptyState,
  PageHeader,
  Pill,
  RowsSkeleton,
  SearchField,
  SegmentedTabs,
  longDate,
  naira,
  shortDate,
} from "@/components/Custom-UI/Dashboard/kit";
import {
  getAllBrandPayouts,
  getBrands,
  getPaymentSplits,
  getProductBrandIds,
} from "@/lib/data/fetches";
import { setBrandCommission, updateBrandStatus } from "@/lib/data/mutations";
import { supabase } from "@/lib/supabase/client";
import { invalidateTable, phoneHref, safeExternalUrl } from "@/lib/utils";
import type { Brand } from "@/types/system-types/Brand";

const DEFAULT_COMMISSION_RATE = 10;

const STATUS: Record<string, { label: string; tone: "warn" | "good" | "bad" }> = {
  pending: { label: "Waiting", tone: "warn" },
  approved: { label: "Live", tone: "good" },
  rejected: { label: "Rejected", tone: "bad" },
};

type Tab = "all" | "pending" | "approved" | "rejected";
type Payout = { brand_id: string; bank_name: string; account_number: string; account_name: string; commission_rate: number };
type Stats = { products: number; sales: number; orders: number };

function BrandsPage() {
  const params = useSearchParams();
  const [tab, setTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(params.get("brand"));

  const { data: brands, isLoading } = useQuery(getBrands());
  const { data: payouts } = useQuery(getAllBrandPayouts());
  const { data: products } = useQuery(getProductBrandIds());
  const { data: splits } = useQuery(getPaymentSplits());

  const payoutBy = useMemo(
    () => new Map((payouts ?? []).map((p) => [p.brand_id, p as Payout])),
    [payouts],
  );
  const stats = useMemo(() => {
    const map = new Map<string, Stats>();
    const get = (id: string) => map.get(id) ?? map.set(id, { products: 0, sales: 0, orders: 0 }).get(id)!;
    for (const p of products ?? []) get(p.brand_id).products += 1;
    for (const s of splits ?? []) {
      const entry = get(s.brand_id);
      entry.sales += Number(s.gross_amount);
      entry.orders += 1;
    }
    return map;
  }, [products, splits]);

  const all = (brands ?? []) as Brand[];
  const counts = {
    all: all.length,
    pending: all.filter((b) => b.status === "pending").length,
    approved: all.filter((b) => b.status === "approved").length,
    rejected: all.filter((b) => b.status === "rejected").length,
  };
  const q = search.trim().toLowerCase();
  const shown = all
    .filter((b) => tab === "all" || b.status === tab)
    .filter((b) => !q || b.name.toLowerCase().includes(q) || b.email.toLowerCase().includes(q))
    // Waiting brands first, then newest.
    .sort((a, b) =>
      a.status === "pending" && b.status !== "pending"
        ? -1
        : b.status === "pending" && a.status !== "pending"
          ? 1
          : b.created_at.localeCompare(a.created_at),
    );
  const open = all.find((b) => b.id === openId) ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Brands."
        aside={
          brands
            ? counts.pending > 0
              ? `${counts.approved} live, ${counts.pending} waiting for you.`
              : `${counts.approved} live.`
            : null
        }
        description="Approve a brand to put its products, collections, events and articles in front of shoppers. Open one to set its commission."
      />

      {isLoading ? (
        <RowsSkeleton rows={6} />
      ) : all.length === 0 ? (
        <EmptyState icon={Store} title="No brands yet">
          Brands that sign up appear here for you to approve.
        </EmptyState>
      ) : (
        <>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <SegmentedTabs
              label="Brand status"
              value={tab}
              onChange={setTab}
              options={[
                { value: "all", label: "All", count: counts.all },
                { value: "pending", label: "Waiting", count: counts.pending },
                { value: "approved", label: "Live", count: counts.approved },
                { value: "rejected", label: "Rejected", count: counts.rejected },
              ]}
            />
            <SearchField value={search} onChange={setSearch} placeholder="Search name or email" />
          </div>

          {shown.length === 0 ? (
            <p className="rounded-2xl border border-dashed py-12 text-center text-neutral-500">No brands here.</p>
          ) : (
            <div className="overflow-hidden rounded-2xl border bg-lightSurface dark:bg-darkSurface">
              <table className="w-full text-left">
                <thead className="hidden border-b text-sm text-neutral-500 md:table-header-group">
                  <tr>
                    <th className="py-3 pr-3 pl-5 font-medium">Brand</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="hidden px-3 py-3 text-right font-medium lg:table-cell">Products</th>
                    <th className="hidden px-3 py-3 text-right font-medium lg:table-cell">Sales</th>
                    <th className="px-3 py-3 text-right font-medium">Commission</th>
                    <th className="hidden py-3 pr-5 pl-3 font-medium xl:table-cell">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {shown.map((brand) => {
                    const payout = payoutBy.get(brand.id);
                    const s = stats.get(brand.id);
                    const status = STATUS[brand.status] ?? { label: brand.status, tone: "warn" as const };
                    return (
                      <tr
                        key={brand.id}
                        onClick={() => setOpenId(brand.id)}
                        className="group cursor-pointer transition-colors hover:bg-neutral-50 dark:hover:bg-neutral-900/60"
                      >
                        <td className="py-3 pr-3 pl-4 md:pl-5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenId(brand.id);
                            }}
                            className="flex items-center gap-3 text-left"
                          >
                            <UserAvatar src={brand.profile_picture} name={brand.name} kind="brand" size={40} />
                            <span className="min-w-0">
                              <span className="block truncate font-medium group-hover:underline group-hover:underline-offset-4">
                                {brand.name}
                              </span>
                              <span className="block truncate text-sm text-neutral-500">{brand.email}</span>
                            </span>
                          </button>
                        </td>
                        <td className="px-3 py-3">
                          <Pill tone={status.tone}>{status.label}</Pill>
                        </td>
                        <td className="hidden px-3 py-3 text-right tabular-nums lg:table-cell">{s?.products ?? 0}</td>
                        <td className="hidden px-3 py-3 text-right tabular-nums lg:table-cell">{naira(s?.sales ?? 0)}</td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          {payout ? (
                            `${Number(payout.commission_rate)}%`
                          ) : (
                            <span className="text-sm text-neutral-400">No bank yet</span>
                          )}
                        </td>
                        <td className="hidden py-3 pr-5 pl-3 text-sm text-neutral-500 xl:table-cell">
                          {shortDate(brand.created_at)}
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

      <Sheet open={!!open} onOpenChange={(next) => !next && setOpenId(null)}>
        <SheetContent className="w-full overflow-y-auto p-0 sm:max-w-lg">
          {open ? (
            <BrandDetail
              key={open.id}
              brand={open}
              payout={payoutBy.get(open.id)}
              stats={stats.get(open.id) ?? { products: 0, sales: 0, orders: 0 }}
            />
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function BrandDetail({ brand, payout, stats }: { brand: Brand; payout?: Payout; stats: Stats }) {
  const queryClient = useQueryClient();
  const [rate, setRate] = useState(String(payout ? Number(payout.commission_rate) : DEFAULT_COMMISSION_RATE));
  const website = safeExternalUrl(brand.url);
  const status = STATUS[brand.status] ?? { label: brand.status, tone: "warn" as const };

  const review = useMutation({
    mutationFn: (next: "approved" | "rejected") => updateBrandStatus(supabase, brand.id, next),
    onSuccess: (_d, next) => {
      invalidateTable(queryClient, "brands");
      toast.success(next === "approved" ? `${brand.name} is live. They've been told.` : `${brand.name} is hidden from shoppers.`);
    },
    onError: () => toast.error("That didn't save. Try again."),
  });

  const commission = useMutation({
    mutationFn: (value: number) => setBrandCommission(brand.id, value),
    onSuccess: ({ rate: saved }) => {
      invalidateTable(queryClient, "brand_payouts");
      setRate(String(saved));
      toast.success(`${brand.name}'s commission is now ${saved}% on new orders.`);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const current = payout ? Number(payout.commission_rate) : null;
  const typed = Number(rate);
  const rateValid = rate.trim() !== "" && Number.isFinite(typed) && typed >= 0 && typed < 100;
  const changed = current !== null && rateValid && typed !== current;
  // What the brand would get from a ₦10,000 item at the typed rate.
  const example = rateValid ? 10000 - Math.round((10000 * typed) / 100) : null;

  return (
    <div>
      <div className="relative h-32 bg-neutral-200 dark:bg-neutral-900">
        {brand.banner_image ? (
          <Image src={brand.banner_image} alt="" fill sizes="512px" className="object-cover" />
        ) : null}
      </div>
      <div className="space-y-8 px-6 pb-10">
        <div className="-mt-10 space-y-3">
          <UserAvatar
            src={brand.profile_picture}
            name={brand.name}
            kind="brand"
            size={80}
            className="ring-4 ring-white dark:ring-neutral-950"
          />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-semibold tracking-tight">{brand.name}</h2>
              <Pill tone={status.tone}>{status.label}</Pill>
            </div>
            <p className="text-neutral-500">{brand.email}</p>
          </div>
          {brand.description ? <p className="text-neutral-700 dark:text-neutral-300">{brand.description}</p> : null}
          <ul className="space-y-1.5 text-sm">
            {website ? (
              <li className="flex items-center gap-2">
                <ExternalLink className="size-4 text-neutral-400" />
                <a href={website} target="_blank" rel="noreferrer" className="truncate underline-offset-4 hover:underline">
                  {brand.url}
                </a>
              </li>
            ) : null}
            {brand.contact ? (
              <li className="flex items-center gap-2">
                <Phone className="size-4 text-neutral-400" />
                <a href={phoneHref(brand.contact) ?? undefined} className="hover:underline">
                  {brand.contact}
                </a>
              </li>
            ) : null}
            {brand.location ? (
              <li className="flex items-center gap-2">
                <MapPin className="size-4 text-neutral-400" />
                {brand.location}
              </li>
            ) : null}
          </ul>
          <p className="text-sm text-neutral-500">Joined {longDate(brand.created_at)}</p>
        </div>

        <dl className="grid grid-cols-3 divide-x rounded-2xl border">
          {[
            ["Products", stats.products.toLocaleString("en-NG")],
            ["Orders", stats.orders.toLocaleString("en-NG")],
            ["Sales", naira(stats.sales, { compact: stats.sales >= 1_000_000 })],
          ].map(([label, value]) => (
            <div key={label} className="space-y-1 p-4">
              <dt className="text-sm text-neutral-500">{label}</dt>
              <dd className="text-xl font-semibold tracking-tight">{value}</dd>
            </div>
          ))}
        </dl>

        <section className="space-y-3">
          <h3 className="flex items-center gap-2 font-semibold">
            <Percent className="size-4" /> Commission
          </h3>
          {payout ? (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (changed) commission.mutate(typed);
              }}
            >
              <div className="flex gap-2">
                <div className="relative w-32">
                  <Input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={99.99}
                    step={0.01}
                    value={rate}
                    onChange={(e) => setRate(e.target.value)}
                    aria-label="Commission rate in percent"
                    className="pr-8 text-lg tabular-nums"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-neutral-500">%</span>
                </div>
                <Button type="submit" className="rounded-full" disabled={!changed || commission.isPending}>
                  {commission.isPending ? "Saving" : "Save rate"}
                </Button>
              </div>
              <p className="text-sm text-neutral-500">
                {example !== null
                  ? `On a ₦10,000 item the brand gets ${naira(example)} and Drape keeps ${naira(10000 - example)}. `
                  : "Enter a rate from 0 to 99.99. "}
                Applies to orders placed after you save; earlier orders keep the rate they were placed at.
              </p>
            </form>
          ) : (
            <p className="rounded-xl border border-dashed p-4 text-sm text-neutral-500">
              {brand.name} hasn&apos;t connected a bank account, so they can&apos;t take orders yet. They start
              on {DEFAULT_COMMISSION_RATE}% when they do, and you can change it here after that.
            </p>
          )}
        </section>

        {payout ? (
          <section className="space-y-2">
            <h3 className="flex items-center gap-2 font-semibold">
              <Landmark className="size-4" /> Payouts
            </h3>
            <p className="text-sm">
              {payout.bank_name} ····{payout.account_number.slice(-4)}
              <span className="text-neutral-500"> · {payout.account_name}</span>
            </p>
          </section>
        ) : null}

        <section className="space-y-3 border-t pt-6">
          <h3 className="font-semibold">Visibility</h3>
          {brand.status === "pending" ? (
            <div className="flex gap-2">
              <Button className="flex-1 rounded-full" disabled={review.isPending} onClick={() => review.mutate("approved")}>
                <Check /> Approve
              </Button>
              <Button
                variant="outline"
                className="flex-1 rounded-full"
                disabled={review.isPending}
                onClick={() => review.mutate("rejected")}
              >
                <X /> Reject
              </Button>
            </div>
          ) : brand.status === "rejected" ? (
            <>
              <p className="text-sm text-neutral-500">Hidden from shoppers. Approving puts everything back up.</p>
              <Button className="rounded-full" disabled={review.isPending} onClick={() => review.mutate("approved")}>
                <Check /> Approve {brand.name}
              </Button>
            </>
          ) : (
            <>
              <p className="text-sm text-neutral-500">Live: shoppers can see and buy everything {brand.name} lists.</p>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" className="rounded-full" disabled={review.isPending}>
                    Hide {brand.name}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Hide {brand.name} from shoppers?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Their products, collections, events and articles come down, and they&apos;re told their
                      application wasn&apos;t approved. Orders already paid for still need fulfilling. You can
                      approve them again later.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep them live</AlertDialogCancel>
                    <AlertDialogAction onClick={() => review.mutate("rejected")}>Hide brand</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default function AdminBrandsPage() {
  // ?brand=<id> opens that brand's panel.
  return (
    <Suspense fallback={<RowsSkeleton rows={6} />}>
      <BrandsPage />
    </Suspense>
  );
}
