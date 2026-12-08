import LaunchPanel, { type LaunchContent } from "./LaunchPanel";
import LoadingSkeleton from "../Skeletons/LoadingSkeleton";
import { Product } from "@/types/system-types/Product";
import ProductCard from "../Cards/ProductCard";

const NewArrivalsSection = ({
  products,
  isLoadingProducts,
  launch,
}: {
  products: Product[];
  isLoadingProducts: boolean;
  launch?: LaunchContent;
}) => {
  return (
    <section className="space-y-6 px-4 md:px-5">
      <h2 className="text-3xl sm:text-5xl lg:text-6xl font-semibold tracking-tighter">
        New Arrivals.
      </h2>

      {isLoadingProducts ? (
        <LoadingSkeleton length={4} height="md:h-[400px]" />
      ) : launch ? (
        <LaunchPanel {...launch} />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5 xl:gap-8">
          {products.slice(0, 8).map((product) => (
            <ProductCard item={product} key={product.id} />
          ))}
        </div>
      )}
    </section>
  );
};

export default NewArrivalsSection;
