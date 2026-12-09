"use client";

import { Button } from "@/components/Shad-UI/button";
import { cn } from "@/lib/utils";
import { Article } from "@/types/system-types/Article";
import { Collection } from "@/types/system-types/Collection";
import { Event } from "@/types/system-types/Event";
import { Product } from "@/types/system-types/Product";
import { ShoppingCart } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { toggleCart } from "@/lib/mutations";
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
}: {
  item: Collection | Product | Article | Event;
  quantity: number;
  itemType: string;
  variantId?: string | null;
  /** When set, the button is disabled and this explains why on hover. */
  disabledReason?: string;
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
        toast.success("Added to cart!");
      } else {
        toast("Removed from cart");
      }

      // Simply invalidate all bookmark queries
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
      toast.info("You must be logged in to add to cart");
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
      variant={"outline"}
      size={"icon"}
      onClick={handleClick}
      disabled={isPending || !!disabledReason}
      aria-label={disabledReason ?? (isInTheCart ? "Remove from cart" : "Add to cart")}
      className={cn(
        "min-w-10 hover:text-white transition-colors",
        isInTheCart
          ? "bg-brandLight hover:bg-brandLight/70 dark:bg-brandDark text-white dark:text-gray-900"
          : "bg-transparent dark:bg-transparent hover:bg-neutral-600",
        isPending && "opacity-50 cursor-not-allowed",
      )}
    >
      <ShoppingCart
        className={cn("transition-transform", isPending && "animate-pulse")}
      />
    </Button>
  );

  if (!disabledReason) return button;

  // A disabled button gets no pointer events, so the tooltip hangs on a span.
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span tabIndex={0} className="inline-flex">
            {button}
          </span>
        </TooltipTrigger>
        <TooltipContent>{disabledReason}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export default AddToCart;
