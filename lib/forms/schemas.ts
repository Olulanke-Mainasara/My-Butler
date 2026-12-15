import * as z from "zod";

export const profileFormSchema = z.object({
  username: z
    .string()
    .min(2, {
      message: "Username must be at least 2 characters.",
    })
    .max(30, {
      message: "Username must not be longer than 30 characters.",
    })
    .optional(),
  email: z.string().email().optional(),
  location: z
    .string()
    .min(2, {
      message: "Location must be at least 2 characters.",
    })
    .optional(),
});

export const appearanceFormSchema = z.object({
  theme: z.enum(["light", "dark", "system"], "Please select a theme."),
});

export const brandProfileFormSchema = z.object({
  name: z
    .string()
    .min(2, "Username must be at least 2 characters.")
    .max(30, "Username must not be longer than 30 characters.")
    .optional(),
  email: z.email("Invalid email address.").optional(),
  location: z
    .string()
    .min(2, "Location must be at least 2 characters.")
    .optional(),
  description: z
    .string()
    .min(2, "Description must be at least 2 characters.")
    .optional(),
  url: z.url({ protocol: /^https?$/, message: "Enter a web address starting with https://." }).optional(),
  contact: z
    .string()
    .regex(
      /^\+?[0-9]{7,15}$/,
      "Enter a valid phone number (7–15 digits, optional +)."
    )
    .optional(),
});

export const collectionFormSchema = z.object({
  name: z.string().min(2, "Collection name must be at least 2 characters."),
  description: z.string().optional(),
  category_id: z.number().min(1, "Please select a category."),
  display_image: z.string().optional(),
});

// Number inputs hand the form a number (see the product form's onChange),
// or undefined while empty, which reads as "required" rather than a type
// error. A product doesn't have to be in a collection: "" means none.
export const productFormSchema = z.object({
  name: z.string().trim().min(1, "Give the product a name."),
  description: z.string().trim().min(1, "Describe the product."),
  price: z.number({ error: "Enter a price." }).min(0, "The price can't be negative."),
  stock_quantity: z
    .number({ error: "Enter how many you have." })
    .int("Stock is a whole number.")
    .min(0, "Stock can't be negative."),
  category_id: z.number({ error: "Choose a category." }).min(1, "Choose a category."),
  collection_id: z.union([z.uuid(), z.literal("")]).optional(),
  features: z.array(z.string(), "At least one feature is required."),
  specifications: z
    .record(z.string(), z.string().min(1, "Value is required"))
    .refine(
      (obj) => Object.keys(obj).length > 0,
      "At least one specification is required."
    ),
  free_shipping: z.boolean().default(false),
  warranty_years: z.number().min(0).default(0),
  return_days: z.number().min(0).default(0),
});

export const articleSchema = z.object({
  author: z.string().min(1, "Author name is required"),
  author_bio: z.string().optional(),
  content: z.string().min(1, "Content is required"),
  description: z.string().optional(),
  reading_time_minutes: z.number().min(1).default(5),
  title: z.string().min(1, "Title is required"),
});

export const loginSchema = z.object({
  email: z.email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const signupSchema = z.discriminatedUnion("role", [
  z.object({
    role: z.literal("customer"),
    fname: z.string().min(1, "First name is required."),
    lname: z.string().min(1, "Last name is required."),
    email: z.email("Please enter a valid email address."),
    password: z.string().min(6, "Password must be at least 6 characters."),
  }),
  z.object({
    role: z.literal("brand"),
    brandName: z.string().min(1, "Brand name is required."),
    brandDescription: z.string().min(1, "Brand description is required."),
    brandURL: z.url("Please enter a valid URL."),
    contactNumber: z
      .string()
      .regex(
        /^\+?[0-9]{7,15}$/,
        "Enter a valid phone number (7–15 digits, optional +)."
      ),
    brandLocation: z.string().optional(),
    email: z.email("Please enter a valid email address."),
    password: z.string().min(6, "Password must be at least 6 characters."),
  }),
]);

export const resetPasswordRequestSchema = z.object({
  email: z.email("Please enter a valid email address."),
});

export const changePasswordSchema = z
  .object({
    password: z.string().min(6, "Password must be at least 6 characters."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

// Changing the password from Settings. The current password is checked in
// the form, and only for accounts that have one (Google-only accounts don't).
export const accountPasswordSchema = z
  .object({
    currentPassword: z.string(),
    password: z.string().min(6, "Password must be at least 6 characters."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const reviewSchema = z.object({
  rating: z.number().min(1, "Please select a star rating.").max(5),
  review_text: z.string().optional(),
});

export const eventSchema = z.object({
  admission_price: z.number().min(0).default(0),
  capacity: z.number().min(1).default(100),
  description: z.string().optional(),
  duration_hours: z.number().min(1).default(8),
  end_date: z.string().optional(),
  exhibitor_count: z.number().min(0).default(0),
  featured_speakers_description: z.string().optional(),
  is_virtual: z.boolean().default(false),
  location: z.string().optional(),
  parking_available: z.boolean().default(false),
  registration_basis: z.string().default("First come, first served basis"),
  start_date: z.string().min(1, "Start date is required"),
  tickets_url: z
    .union([
      z.literal(""),
      z.url({ protocol: /^https?$/, message: "Enter a link starting with https://." }),
    ])
    .optional(),
  title: z.string().min(1, "Title is required"),
});

// A brand's payout bank account, checked on the client and again by the
// /api/brand/payouts routes.
export const payoutAccountSchema = z.object({
  bankCode: z
    .string()
    .trim()
    .regex(/^[0-9A-Za-z]{1,12}$/, { message: "Choose your bank." }),
  accountNumber: z
    .string()
    .trim()
    .regex(/^\d{10}$/, { message: "Enter your 10-digit account number." }),
});

export type PayoutAccount = z.infer<typeof payoutAccountSchema>;

// A brand's flat delivery fee, in naira.
export const deliveryFeeSchema = z.object({
  fee: z.coerce
    .number({ message: "Enter an amount in naira." })
    .min(0, { message: "The fee can't be negative." })
    .max(100_000, { message: "The fee can be at most ₦100,000." }),
});

// The share of a brand's item sales Drape keeps, in percent. Matches the
// brand_payouts.commission_rate check (0 <= rate < 100, two decimals).
export const commissionRateSchema = z.object({
  rate: z.coerce
    .number({ message: "Enter a percentage." })
    .min(0, { message: "The rate can't be negative." })
    .max(99.99, { message: "The rate must be under 100%." })
    // A tolerance, since 10.1 * 100 is 1010.0000000000001 in floating point.
    .refine((n) => Math.abs(Math.round(n * 100) - n * 100) < 1e-6, {
      message: "Use at most two decimal places.",
    }),
});
