"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ProductForm } from "../product-form";

// ?collection=<id> pre-picks a collection, which is where creating a new
// collection sends the brand next.
function NewProduct() {
  const collectionId = useSearchParams().get("collection") ?? undefined;
  return <ProductForm defaultCollectionId={collectionId} />;
}

export default function NewProductPage() {
  return (
    <Suspense>
      <NewProduct />
    </Suspense>
  );
}
