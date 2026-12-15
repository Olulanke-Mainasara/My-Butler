"use client";

import React from "react";
import { cn } from "@/lib/utils";
import type { ProductVariant } from "@/types/system-types/ProductVariant";

type Choice = { size: string | null; color: string | null };

function uniq(values: (string | null)[]): string[] {
  return [...new Set(values.filter((v): v is string => !!v))];
}

/**
 * Size and colour chips for a product with variants. A chip is disabled when
 * no in-stock variant has it together with the other choice already made.
 * Calls onSelect with the matching variant, or null until the choice is
 * complete.
 */
export function VariantPicker({
  variants,
  onSelect,
}: {
  variants: ProductVariant[];
  onSelect: (variant: ProductVariant | null) => void;
}) {
  const [choice, setChoice] = React.useState<Choice>({ size: null, color: null });

  const sizes = uniq(variants.map((v) => v.size));
  const colors = uniq(variants.map((v) => v.color));

  const inStock = (size: string | null, color: string | null) =>
    variants.some(
      (v) =>
        v.stock_quantity > 0 &&
        (size === null || v.size === size) &&
        (color === null || v.color === color),
    );

  const choose = (next: Choice) => {
    setChoice(next);
    const complete =
      (sizes.length === 0 || next.size !== null) && (colors.length === 0 || next.color !== null);
    const match = complete
      ? variants.find((v) => (v.size ?? null) === next.size && (v.color ?? null) === next.color)
      : undefined;
    onSelect(match && match.stock_quantity > 0 ? match : null);
  };

  return (
    <div className="space-y-4">
      {sizes.length > 0 && (
        <ChipRow
          label="Size"
          options={sizes}
          value={choice.size}
          isAvailable={(size) => inStock(size, choice.color)}
          onChange={(size) => choose({ ...choice, size })}
        />
      )}
      {colors.length > 0 && (
        <ChipRow
          label="Colour"
          options={colors}
          value={choice.color}
          isAvailable={(color) => inStock(choice.size, color)}
          onChange={(color) => choose({ ...choice, color })}
        />
      )}
    </div>
  );
}

function ChipRow({
  label,
  options,
  value,
  isAvailable,
  onChange,
}: {
  label: string;
  options: string[];
  value: string | null;
  isAvailable: (option: string) => boolean;
  onChange: (option: string | null) => void;
}) {
  return (
    <div role="group" aria-label={label} className="space-y-2">
      <p className="text-sm font-medium">
        {label}
        {value && <span className="font-normal text-neutral-500"> · {value}</span>}
      </p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = option === value;
          const available = isAvailable(option);
          return (
            <button
              key={option}
              type="button"
              aria-pressed={selected}
              disabled={!available && !selected}
              onClick={() => onChange(selected ? null : option)}
              className={cn(
                "h-10 min-w-12 rounded-full border px-4 text-sm transition-[background-color,border-color,color,transform,scale] duration-150 ease-out active:scale-95",
                selected
                  ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
                  : "border-neutral-300 hover:border-black dark:border-neutral-700 dark:hover:border-white",
                !available && !selected && "cursor-not-allowed line-through opacity-40 hover:border-neutral-300 dark:hover:border-neutral-700",
              )}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}
