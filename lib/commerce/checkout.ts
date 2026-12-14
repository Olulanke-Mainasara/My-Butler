import * as z from "zod";

// Checkout pieces shared by the cart (browser) and /api/checkout (server).

export const NIGERIAN_STATES = [
  "Abia",
  "Adamawa",
  "Akwa Ibom",
  "Anambra",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Delta",
  "Ebonyi",
  "Edo",
  "Ekiti",
  "Enugu",
  "Gombe",
  "Imo",
  "Jigawa",
  "Kaduna",
  "Kano",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Lagos",
  "Nasarawa",
  "Niger",
  "Ogun",
  "Ondo",
  "Osun",
  "Oyo",
  "Plateau",
  "Rivers",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
  "Federal Capital Territory",
] as const;

export const shippingAddressSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, { message: "Enter the name of the person receiving the order." })
    .max(120, { message: "Keep the name under 120 characters." }),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ]{7,20}$/, { message: "Enter a phone number, like +234 801 234 5678." }),
  street: z
    .string()
    .trim()
    .min(3, { message: "Enter the street address." })
    .max(200, { message: "Keep the address under 200 characters." }),
  city: z
    .string()
    .trim()
    .min(2, { message: "Enter the city or town." })
    .max(80, { message: "Keep the city under 80 characters." }),
  state: z.enum(NIGERIAN_STATES, { message: "Choose a state." }),
  notes: z
    .string()
    .trim()
    .max(300, { message: "Keep delivery notes under 300 characters." })
    .optional(),
});

export type ShippingAddress = z.infer<typeof shippingAddressSchema>;

export const CHECKOUT_FALLBACK_MESSAGE = "Checkout didn't go through. Please try again.";

/**
 * Turns a coded error from create_checkout_order (`CODE` or `CODE:detail`)
 * into the copy the cart shows.
 */
export function checkoutErrorMessage(raw: string): string {
  const message = raw.trim();

  if (message === "EMPTY_CART") return "Your cart is empty.";

  const outOfStock = message.match(/^OUT_OF_STOCK:(.*):(\d+)$/);
  if (outOfStock) {
    const [, name, available] = outOfStock;
    return available === "0"
      ? `${name} is out of stock.`
      : `Only ${available} of ${name} left. Lower the quantity to continue.`;
  }

  if (message.startsWith("NOT_TAKING_ORDERS:")) {
    const brand = message.slice("NOT_TAKING_ORDERS:".length);
    return `${brand} isn't taking orders yet. Remove their items to continue.`;
  }

  const tooMany = message.match(/^TOO_MANY_BRANDS:(\d+)$/);
  if (tooMany) {
    return `You can buy from up to ${tooMany[1]} brands in one order. Move some items to a second order.`;
  }

  if (message === "INVALID_VARIANT" || message === "VARIANT_REQUIRED") {
    return "One of your items needs a size or colour. Remove it and add it again from its page.";
  }

  if (message === "ORDER_TOO_SMALL") {
    return "This order is too small to pay for online. Add more items to continue.";
  }

  return CHECKOUT_FALLBACK_MESSAGE;
}
