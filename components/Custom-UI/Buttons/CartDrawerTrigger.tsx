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
import { ShoppingCart } from "lucide-react";
import { useCart } from "@/components/Providers/AllProviders";
import { useCustomerProfile } from "@/components/Providers/UserProvider";
import { CartPlaceholder } from "../Placeholders/CartPlaceholder";
import CartItemCard from "../Cards/CartItemCard";
import { ProfileStatusFallback } from "../Placeholders/ProfileStatusFallback";
import { usePathname } from "next/navigation";
import { getProductsByIds, getVariantsByIds } from "@/lib/fetches";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";

export default function CartDrawerTrigger() {
  const [open, setOpen] = React.useState(false);
  const [openMobile, setOpenMobile] = React.useState(false);
  const customerProfile = useCustomerProfile();
  const pathname = usePathname();
  const cart = useCart();

  const productIds = (cart ?? [])
    .filter((item) => item.item_type === "product" && item.item_id)
    .map((item) => item.item_id as string);

  const { data: products } = useQuery(getProductsByIds(productIds), {
    enabled: productIds.length > 0,
  });

  const productsById = new Map((products ?? []).map((p) => [p.id, p]));

  const variantIds = (cart ?? []).flatMap((item) =>
    item.item_type === "product" && item.variant_id ? [item.variant_id] : [],
  );
  const { data: variants } = useQuery(getVariantsByIds(variantIds), {
    enabled: variantIds.length > 0,
  });
  const variantsById = new Map((variants ?? []).map((v) => [v.id, v]));

  return (
    <>
      <div className="md:hidden">
        <Drawer open={openMobile} onOpenChange={setOpenMobile}>
          <DrawerTrigger asChild>
            <ShoppingCart />
          </DrawerTrigger>
          <DrawerContent className="h-[65dvh] max-h-[90dvh]">
            <DrawerHeader className="text-left pb-0">
              <DrawerTitle>Your cart</DrawerTitle>
              <DrawerDescription>
                Preview the items in your cart.
              </DrawerDescription>
            </DrawerHeader>
            {!customerProfile ? (
              <ProfileStatusFallback
                info="the items in your cart"
                close={setOpenMobile}
              />
            ) : (
              <section className="px-4 pb-4 h-full overflow-y-scroll">
                {!cart || cart.length === 0 ? (
                  <CartPlaceholder />
                ) : (
                  cart.map((item) => {
                    const product = productsById.get(item.item_id ?? "");
                    if (!product) return null;
                    return (
                      <CartItemCard
                        key={item.id}
                        cartItem={item}
                        product={product}
                        variant={variantsById.get(item.variant_id ?? "")}
                      />
                    );
                  })
                )}
              </section>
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
          <DialogTrigger asChild className="cursor-pointer">
            <ShoppingCart />
          </DialogTrigger>
          <DialogContent className="sm:max-w-181.25 h-fit max-h-[55dvh] xl:max-h-[70dvh] gap-0">
            <DialogHeader className="pb-0">
              <DialogTitle>Your cart</DialogTitle>
              <DialogDescription>
                Preview the items in your cart.
              </DialogDescription>
            </DialogHeader>
            {!customerProfile ? (
              <ProfileStatusFallback info="the items in your cart" close={setOpen} />
            ) : (
              <section className="mt-3 h-full max-h-110 overflow-scroll">
                {!cart || cart.length === 0 ? (
                  <CartPlaceholder />
                ) : (
                  cart.map((item) => {
                    const product = productsById.get(item.item_id ?? "");
                    if (!product) return null;
                    return (
                      <CartItemCard
                        key={item.id}
                        cartItem={item}
                        product={product}
                        variant={variantsById.get(item.variant_id ?? "")}
                      />
                    );
                  })
                )}
              </section>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}
