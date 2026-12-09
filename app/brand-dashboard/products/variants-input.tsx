"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/Shad-UI/button";
import { Input } from "@/components/Shad-UI/input";
import { newId } from "@/lib/utils";
import type { ProductVariant, VariantInput } from "@/types/system-types/ProductVariant";

/** What the editor holds while the brand types: numbers stay strings until save. */
export type VariantDraft = {
  key: string;
  id?: string;
  size: string;
  color: string;
  sku: string;
  stock: string;
  priceOverride: string;
};

export function toVariantDrafts(variants: ProductVariant[] | null | undefined): VariantDraft[] {
  return (variants ?? []).map((v) => ({
    key: v.id,
    id: v.id,
    size: v.size ?? "",
    color: v.color ?? "",
    sku: v.sku ?? "",
    stock: String(v.stock_quantity),
    priceOverride: v.price_override === null ? "" : String(v.price_override),
  }));
}

/** The rows to save, or the first problem to show the brand. */
export function fromVariantDrafts(
  drafts: VariantDraft[],
): { rows: VariantInput[]; error: null } | { rows: null; error: string } {
  const seen = new Set<string>();
  const rows: VariantInput[] = [];

  for (const [index, draft] of drafts.entries()) {
    const n = index + 1;
    const size = draft.size.trim() || null;
    const color = draft.color.trim() || null;

    if (!size && !color) {
      return { rows: null, error: `Variant ${n} needs a size or a colour.` };
    }

    const combo = `${size?.toLowerCase() ?? ""}|${color?.toLowerCase() ?? ""}`;
    if (seen.has(combo)) {
      return { rows: null, error: `Variant ${n} repeats a size and colour already listed.` };
    }
    seen.add(combo);

    const stock = Number(draft.stock);
    if (draft.stock.trim() === "" || !Number.isInteger(stock) || stock < 0) {
      return { rows: null, error: `Variant ${n} needs a stock count of 0 or more.` };
    }

    let priceOverride: number | null = null;
    if (draft.priceOverride.trim() !== "") {
      priceOverride = Number(draft.priceOverride);
      if (!Number.isFinite(priceOverride) || priceOverride <= 0) {
        return { rows: null, error: `Variant ${n} has a price that isn't above ₦0.` };
      }
    }

    rows.push({
      id: draft.id,
      size,
      color,
      sku: draft.sku.trim() || null,
      stock_quantity: stock,
      price_override: priceOverride,
    });
  }

  return { rows, error: null };
}

const FIELDS: { name: keyof Omit<VariantDraft, "key" | "id">; label: string; placeholder: string; numeric?: boolean }[] = [
  { name: "size", label: "Size", placeholder: "M" },
  { name: "color", label: "Colour", placeholder: "Indigo" },
  { name: "sku", label: "SKU", placeholder: "Optional" },
  { name: "stock", label: "Stock", placeholder: "0", numeric: true },
  { name: "priceOverride", label: "Price (₦)", placeholder: "Same as product", numeric: true },
];

export function VariantsInput({
  value,
  onChange,
  disabled,
}: {
  value: VariantDraft[];
  onChange: (drafts: VariantDraft[]) => void;
  disabled?: boolean;
}) {
  const update = (key: string, field: keyof VariantDraft, next: string) =>
    onChange(value.map((draft) => (draft.key === key ? { ...draft, [field]: next } : draft)));

  return (
    <div className="space-y-3">
      {value.length > 0 && (
        <div className="space-y-3">
          {value.map((draft, index) => (
            <fieldset
              key={draft.key}
              className="grid grid-cols-2 gap-3 rounded-md border border-neutral-600 p-3 sm:grid-cols-[1fr_1fr_1fr_5rem_8rem_auto] sm:items-end"
              disabled={disabled}
            >
              <legend className="sr-only">Variant {index + 1}</legend>
              {FIELDS.map((field) => (
                <label key={field.name} className="space-y-1 text-sm">
                  <span className="opacity-70">{field.label}</span>
                  <Input
                    value={draft[field.name]}
                    placeholder={field.placeholder}
                    inputMode={field.numeric ? "decimal" : undefined}
                    onChange={(event) => update(draft.key, field.name, event.target.value)}
                  />
                </label>
              ))}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remove variant ${index + 1}`}
                onClick={() => onChange(value.filter((d) => d.key !== draft.key))}
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </fieldset>
          ))}
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        disabled={disabled}
        onClick={() =>
          onChange([
            ...value,
            { key: newId(), size: "", color: "", sku: "", stock: "0", priceOverride: "" },
          ])
        }
      >
        <Plus className="h-4 w-4" />
        Add variant
      </Button>
    </div>
  );
}
