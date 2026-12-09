import { Database } from "@/types/database.types";

export type ProductVariant = Database["public"]["Tables"]["product_variants"]["Row"];

/** One row of the brand's variants editor, as saved by saveProductVariants. */
export type VariantInput = {
  id?: string;
  size: string | null;
  color: string | null;
  sku: string | null;
  stock_quantity: number;
  price_override: number | null;
};
