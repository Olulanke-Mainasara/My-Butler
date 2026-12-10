import Image from "next/image";
import { Link } from "next-view-transitions";
import emptyCartDark from "@/public/Placeholders/Empty-Cart/empty-cart-dark.svg";
import emptyCartLight from "@/public/Placeholders/Empty-Cart/empty-cart-light.svg";
import { Button } from "@/components/Shad-UI/button";

// Both pictures render and CSS picks one, so system dark mode gets the
// right art without waiting for the theme to load.
export function CartPlaceholder({
  onNavigate,
}: {
  /** Closes the dialog or drawer it's shown in, if any. */
  onNavigate?: () => void;
}) {
  return (
    <section className="flex h-full flex-col items-center justify-center py-6 text-center animate-rise-in">
      <Image src={emptyCartLight} alt="" className="size-44 md:size-52 dark:hidden" />
      <Image src={emptyCartDark} alt="" className="hidden size-44 md:size-52 dark:block" />
      <h2 className="mt-2 text-3xl font-semibold tracking-tight">Your cart is empty</h2>
      <p className="mt-2 max-w-xs text-neutral-500">
        Pieces you add from the shop will wait for you here.
      </p>
      <Button className="mt-5" asChild>
        <Link href="/shop" onClick={onNavigate}>
          Browse the shop
        </Link>
      </Button>
    </section>
  );
}
