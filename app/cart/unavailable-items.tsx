"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/Shad-UI/button";
import { supabase } from "@/lib/supabase/client";
import { invalidateTable } from "@/lib/utils";

/**
 * Cart rows whose product can't be shown any more: it was removed, or its
 * brand is no longer approved. Checkout would refuse them, so the customer
 * can clear them here.
 */
export function UnavailableItems({ cartItemIds }: { cartItemIds: string[] }) {
  const queryClient = useQueryClient();

  const remove = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("cart").delete().in("id", cartItemIds);
      if (error) throw error;
    },
    onSuccess: () => invalidateTable(queryClient, "cart"),
    onError: () => toast.error("Couldn't remove those items. Try again."),
  });

  const count = cartItemIds.length;

  return (
    <section
      aria-label="No longer available"
      className="flex flex-col gap-3 rounded-2xl border border-amber-500/40 bg-amber-50 p-4 text-amber-950 md:flex-row md:items-center md:justify-between dark:bg-amber-950/30 dark:text-amber-100"
    >
      <p>
        {count === 1
          ? "An item in your cart is no longer available."
          : `${count} items in your cart are no longer available.`}
      </p>
      <Button variant="outline" disabled={remove.isPending} onClick={() => remove.mutate()}>
        Remove {count === 1 ? "it" : "them"}
      </Button>
    </section>
  );
}
