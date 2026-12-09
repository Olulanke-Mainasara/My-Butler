// How saving a product's variants turns into database writes. Plain
// TypeScript with no imports, so it can be checked from a script.
//
// Stock is the one field sales also change (confirm_order_payment lowers
// it), so it's only written when the brand changed it, and then only
// against the value the form loaded. Everything else is written as is.

export type VariantRowInput = {
  id?: string;
  size: string | null;
  color: string | null;
  sku: string | null;
  stock_quantity: number;
  price_override: number | null;
};

export type VariantWritePlan = {
  /** Loaded variants the brand removed. */
  deleteIds: string[];
  /** New variants, with their stock. */
  inserts: (VariantRowInput & { id: string })[];
  /** Existing variants: every field except stock. */
  updates: {
    id: string;
    fields: Pick<VariantRowInput, "size" | "color" | "sku" | "price_override">;
  }[];
  /** Existing variants whose stock the brand changed, from the loaded value. */
  stockChanges: { id: string; from: number; to: number }[];
};

export function planVariantWrites(
  loaded: { id: string; stock_quantity: number }[],
  rows: VariantRowInput[],
  newId: () => string,
): VariantWritePlan {
  const loadedStock = new Map(loaded.map((v) => [v.id, v.stock_quantity]));
  const plan: VariantWritePlan = { deleteIds: [], inserts: [], updates: [], stockChanges: [] };
  const kept = new Set<string>();

  for (const row of rows) {
    const from = row.id === undefined ? undefined : loadedStock.get(row.id);

    if (row.id === undefined || from === undefined) {
      plan.inserts.push({ ...row, id: newId() });
      continue;
    }

    kept.add(row.id);
    plan.updates.push({
      id: row.id,
      fields: { size: row.size, color: row.color, sku: row.sku, price_override: row.price_override },
    });
    if (row.stock_quantity !== from) {
      plan.stockChanges.push({ id: row.id, from, to: row.stock_quantity });
    }
  }

  plan.deleteIds = loaded.map((v) => v.id).filter((id) => !kept.has(id));
  return plan;
}
