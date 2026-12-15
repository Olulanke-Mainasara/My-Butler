"use client";

import { Button } from "@/components/Shad-UI/button";
import { cn } from "@/lib/utils";
import { Article } from "@/types/system-types/Article";
import { Collection } from "@/types/system-types/Collection";
import { Event } from "@/types/system-types/Event";
import { Product } from "@/types/system-types/Product";
import { Check, ShoppingBag } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { toggleCart } from "@/lib/data/mutations";
import { toast } from "sonner";
import { useCustomerProfile } from "@/components/Providers/UserProvider";
import { useCart } from "@/components/Providers/AllProviders";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/Shad-UI/tooltip";

const AddToCart = ({
  item,
  quantity,
  itemType,
  variantId = null,
  disabledReason,
  priceLabel,
}: {
  item: Collection | Product | Article | Event;
  quantity: number;
  itemType: string;
  variantId?: string | null;
  /** When set, the button is disabled and this explains why on hover. */
  disabledReason?: string;
  /** Shown on the button, e.g. "₦25,000.00". */
  priceLabel?: string;
}) => {
  const customerProfile = useCustomerProfile();
  const cart = useCart();
  const queryClient = useQueryClient();

  // A product in two sizes is two cart rows, so match the variant too.
  const isInTheCart = cart?.some(
    (cartItem) =>
      cartItem.item_id === item.id &&
      (cartItem.variant_id ?? null) === (variantId ?? null),
  );

  const { mutate: handleAddToCart, isPending } = useMutation({
    mutationFn: () =>
      toggleCart(supabase, item.id, quantity, itemType, variantId),

    onSuccess: (data) => {
      if (data === "added") {
        toast.success(`${"name" in item ? item.name : "Item"} added to your cart`);
      } else {
        toast("Removed from your cart");
      }

      // Refresh every cart query (navbar count, dialog, cart page).
      queryClient.invalidateQueries({
        predicate: (query) =>
          Array.isArray(query.queryKey) && query.queryKey.includes("cart"),
      });
    },

    onError: (error) => {
      toast.error("Error modifying cart");
      console.error(error);
    },
  });

  const handleClick = () => {
    if (!customerProfile) {
      toast.info("Log in to add pieces to your cart.");
      return;
    }

    if (!item?.id) {
      toast.error("Invalid ID");
      return;
    }

    handleAddToCart();
  };

  const button = (
    <Button
      size="lg"
      onClick={handleClick}
      disabled={isPending || !!disabledReason}
      aria-label={isInTheCart ? "In your cart. Remove it" : undefined}
      className={cn(
        "group/cart h-12 w-full flex-1 gap-2 rounded-full text-base transition-[background-color,transform,scale] duration-150 ease-out active:scale-[0.98]",
        isInTheCart &&
          "bg-brandLight text-white hover:bg-brandLight/85 dark:bg-brandDark dark:text-black dark:hover:bg-brandDark/85",
        isPending && "opacity-70",
      )}
    >
      {isInTheCart ? (
        <>
          <Check key="in" className="size-4 animate-count-bump" />
          <span className="group-hover/cart:hidden">In your cart</span>
          <span className="hidden group-hover/cart:inline">Remove from cart</span>
        </>
      ) : (
        <>
          <ShoppingBag className={cn("size-4", isPending && "animate-pulse")} />
          {disabledReason ?? "Add to cart"}
          {priceLabel && !disabledReason && (
            <span className="font-normal opacity-70">· {priceLabel}</span>
          )}
        </>
      )}
    </Button>
  );

  if (!disabledReason) return button;

  // A disabled button gets no pointer events, so the tooltip hangs on a span.
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span tabIndex={0} className="flex flex-1">
            {button}
          </span>
        </TooltipTrigger>
        <TooltipContent>{disabledReason}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export default AddToCart;
