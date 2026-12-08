import LoadingSkeleton from "../Skeletons/LoadingSkeleton";
import LaunchPanel, { type LaunchContent } from "./LaunchPanel";
import ArticleCard from "../Cards/ArticleCard";
import { Article } from "@/types/system-types/Article";
import { Button } from "@/components/Shad-UI/button";
import { Link } from "next-view-transitions";

const TopStoriesSection = ({
  news,
  isLoadingNews,
  launch,
}: {
  news: Article[];
  isLoadingNews: boolean;
  launch?: LaunchContent;
}) => {
  return (
    <section className="space-y-4 px-4 md:px-5">
      <div className="flex items-center justify-between gap-5">
        <h2 className="text-3xl sm:text-5xl lg:text-6xl font-semibold tracking-tighter">
          Top Stories.
        </h2>
        {launch ? null : (
          <Button variant="outline" asChild>
            <Link href="/news">View More</Link>
          </Button>
        )}
      </div>

      {isLoadingNews ? (
        <LoadingSkeleton
          length={4}
          height="md:h-96"
          className="md:grid-cols-3 xl:grid-cols-4"
        />
      ) : launch ? (
        <LaunchPanel {...launch} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5 xl:gap-8">
          {news.slice(0, 4).map((newsItem) => (
            <ArticleCard item={newsItem} key={newsItem.id} />
          ))}
        </div>
      )}
    </section>
  );
};

export default TopStoriesSection;
