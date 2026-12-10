import { Button } from "@/components/Shad-UI/button";
import LaunchPanel, { type LaunchContent } from "./LaunchPanel";
import LoadingSkeleton from "../Skeletons/LoadingSkeleton";
import CollectionCard from "../Cards/CollectionCard";
import { Collection } from "@/types/system-types/Collection";
import { Link } from "next-view-transitions";

const DiverseCollectionsSection = ({
  collections,
  isLoadingCollections,
  launch,
}: {
  collections: Collection[];
  isLoadingCollections: boolean;
  launch?: LaunchContent;
}) => {
  return (
    <section className="space-y-6 px-4 md:px-5">
      <div className="flex items-center justify-center gap-5">
        <h2 className="text-3xl sm:text-5xl lg:text-6xl font-semibold tracking-tighter">
          Diverse Collections.
        </h2>
        {launch ? null : (
          <Button variant="outline" asChild>
            <Link href="/collections">View More</Link>
          </Button>
        )}
      </div>

      {isLoadingCollections ? (
        <LoadingSkeleton
          length={3}
          className="xl:grid-cols-3"
          height="h-96 xl:h-130"
        />
      ) : launch ? (
        <LaunchPanel {...launch} />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-5 xl:gap-8">
          {collections.slice(0, 8).map((collection) => (
            <CollectionCard item={collection} key={collection.id} />
          ))}
        </div>
      )}
    </section>
  );
};

export default DiverseCollectionsSection;
