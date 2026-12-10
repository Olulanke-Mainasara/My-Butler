import { Brand } from "@/types/system-types/Brand";
import LoadingSkeleton from "@/components/Custom-UI/Skeletons/LoadingSkeleton";
import BrandCard from "../Cards/BrandCard";
import LaunchPanel, { type LaunchContent } from "./LaunchPanel";
import SectionHeader from "./SectionHeader";

const FeaturedBrandsSection = ({
  brands,
  isLoadingBrands,
  launch,
}: {
  brands: Brand[];
  isLoadingBrands: boolean;
  launch?: LaunchContent;
}) => {
  return (
    <section className="space-y-8 px-4 md:px-5">
      <SectionHeader
        title="Brands worth discovering."
        href={launch ? undefined : "/brands"}
      />

      {isLoadingBrands ? (
        <LoadingSkeleton
          length={4}
          className="grid-cols-2 xl:grid-cols-4"
          height="h-72"
        />
      ) : launch ? (
        <LaunchPanel {...launch} />
      ) : (
        <div className="grid grid-cols-2 gap-4 md:gap-5 xl:grid-cols-4 xl:gap-8">
          {brands.slice(0, 4).map((brand) => (
            <BrandCard key={brand.id} item={brand} />
          ))}
        </div>
      )}
    </section>
  );
};

export default FeaturedBrandsSection;
