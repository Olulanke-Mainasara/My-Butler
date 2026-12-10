import React from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/Shad-UI/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/Shad-UI/drawer";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { Link } from "next-view-transitions";
import { useCustomerProfile } from "@/components/Providers/UserProvider";
import { CartPlaceholder } from "../Placeholders/CartPlaceholder";
import CartItemCard from "../Cards/CartItemCard";
import { ProfileStatusFallback } from "../Placeholders/ProfileStatusFallback";
import { usePathname } from "next/navigation";
import { Button } from "@/components/Shad-UI/button";
import { useCartSummary } from "@/hooks/use-cart-summary";
import { convertRawPriceToReadablePrice } from "@/lib/utils";

/** The bag icon, with a count that pops when it changes. */
function CartIcon({
  count,
  ...props
}: React.ComponentProps<"button"> & { count: number }) {
  return (
  <button
    type="button"
    aria-label={count > 0 ? `Your cart, ${count} items` : "Your cart"}
    className="relative flex cursor-pointer items-center transition-transform duration-150 ease-out active:scale-90"
    {...props}
  >
    <ShoppingBag />
    {count > 0 && (
      <span
        key={count}
        className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brandLight px-1 text-[10px] font-semibold leading-none text-white animate-count-bump dark:bg-brandDark dark:text-black"
      >
        {count > 99 ? "99+" : count}
      </span>
    )}
  </button>
  );
}

/** Items, then a footer with the subtotal and the way to checkout. */
function CartPreview({ close }: { close: (open: boolean) => void }) {
  const summary = useCartSummary();

  if (summary.isEmpty) {
    return (
      <div className="px-4 pb-6 md:px-0">
        <CartPlaceholder onNavigate={() => close(false)} />
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <section className="min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-0 md:pr-1">
        <div className="divide-y">
          {summary.groups.flatMap((group) =>
            group.lines.map((line) => (
              <CartItemCard
                key={line.cartItem.id}
                cartItem={line.cartItem}
                product={line.product}
                variant={line.variant}
              />
            )),
          )}
        </div>
        {summary.unavailableIds.length > 0 && (
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            {summary.unavailableIds.length === 1
              ? "One item is no longer available."
              : `${summary.unavailableIds.length} items are no longer available.`}{" "}
            Open your cart to clear {summary.unavailableIds.length === 1 ? "it" : "them"}.
          </p>
        )}
      </section>

      <footer className="space-y-3 border-t px-4 pt-4 pb-4 md:px-0 md:pb-0">
        <div className="flex items-baseline justify-between">
          <span className="text-neutral-500">Subtotal</span>
          <span className="text-lg font-medium tabular-nums">
            {convertRawPriceToReadablePrice(summary.subtotal)}
          </span>
        </div>
        <p className="text-xs text-neutral-500">
          Delivery is added at checkout, by brand.
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button variant="outline" className="sm:flex-1" asChild>
            <Link href="/cart" onClick={() => close(false)}>
              View cart
            </Link>
          </Button>
          {summary.canCheckout ? (
            <Button className="group sm:flex-1" asChild>
              <Link href="/checkout" onClick={() => close(false)}>
                Checkout
                <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
              </Link>
            </Button>
          ) : (
            <Button className="sm:flex-1" disabled>
              Checkout
            </Button>
          )}
        </div>
        {summary.blockedReason && (
          <p className="text-sm text-red-600 dark:text-red-400">{summary.blockedReason}</p>
        )}
      </footer>
    </div>
  );
}

export default function CartDrawerTrigger() {
  const [open, setOpen] = React.useState(false);
  const [openMobile, setOpenMobile] = React.useState(false);
  const customerProfile = useCustomerProfile();
  const pathname = usePathname();
  const { itemCount } = useCartSummary();

  // Any link inside (a product, checkout, the shop) changes the page; close
  // the dialog and drawer when it does, so they don't sit over the new page.
  // Adjusted while rendering rather than in an effect, per React's guidance.
  const [shownOn, setShownOn] = React.useState(pathname);
  if (shownOn !== pathname) {
    setShownOn(pathname);
    setOpen(false);
    setOpenMobile(false);
  }

  return (
    <>
      <div className="md:hidden">
        <Drawer open={openMobile} onOpenChange={setOpenMobile}>
          <DrawerTrigger asChild>
            <CartIcon count={itemCount} />
          </DrawerTrigger>
          <DrawerContent className="max-h-[85dvh]">
            <DrawerHeader className="text-left pb-0">
              <DrawerTitle>Your cart</DrawerTitle>
              <DrawerDescription>
                {itemCount > 0
                  ? `${itemCount} ${itemCount === 1 ? "item" : "items"}`
                  : "Nothing here yet."}
              </DrawerDescription>
            </DrawerHeader>
            {!customerProfile ? (
              <ProfileStatusFallback
                info="the items in your cart"
                close={setOpenMobile}
              />
            ) : (
              <CartPreview close={setOpenMobile} />
            )}
          </DrawerContent>
        </Drawer>
      </div>

      <div
        className={`hidden ${
          pathname === "/camera" || pathname === "/combine/personal"
            ? "md:hidden"
            : "md:block"
        }`}
      >
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <CartIcon count={itemCount} />
          </DialogTrigger>
          <DialogContent className="flex max-h-[80dvh] flex-col gap-0 sm:max-w-xl">
            <DialogHeader className="pb-0">
              <DialogTitle>Your cart</DialogTitle>
              <DialogDescription>
                {itemCount > 0
                  ? `${itemCount} ${itemCount === 1 ? "item" : "items"}`
                  : "Nothing here yet."}
              </DialogDescription>
            </DialogHeader>
            {!customerProfile ? (
              <ProfileStatusFallback info="the items in your cart" close={setOpen} />
            ) : (
              <CartPreview close={setOpen} />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}
