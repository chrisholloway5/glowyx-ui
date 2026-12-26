import { type Article, ArticleCard, ArticleMedia, SamplePicture } from "glowyx-ui";

const boats = { id: "boats", name: "Boats", href: "#boats" };
const gardens = { id: "gardens", name: "Gardens", href: "#gardens" };
const ines = { id: "ines", name: "Ines Farrow", href: "#ines-farrow" };
const tomas = { id: "tomas", name: "Tomas Lind", href: "#tomas-lind" };

const articles: readonly (Article & { scene?: "workshop" | "harbour" })[] = [
  {
    id: "two-new-planks",
    href: "#two-new-planks",
    title: "Two new planks",
    summary: "Larch, a steam box made of drainpipe, and four minutes to bend each plank.",
    topics: [boats],
    authors: [ines, tomas],
    published: "2026-04-09",
    scene: "workshop",
  },
  {
    id: "drying-a-hull",
    href: "#drying-a-hull",
    title: "Drying a hull slowly enough that nothing splits",
    summary:
      "A boat that has stood dry for thirty years needs water before it needs anything else. We weighed one loose board every Sunday from October to February, and wrote down both weeks in which we lost patience.",
    topics: [boats],
    authors: [ines],
    published: "2026-03-15",
    scene: "harbour",
  },
  {
    id: "old-apple-tree",
    href: "#old-apple-tree",
    title: "Pruning an old apple tree",
    summary: "Take a third, then stop.",
    topics: [gardens],
    authors: [tomas],
    published: "2026-01-26",
    kind: "film",
  },
];

export default function ArticlePartsBasic() {
  return (
    <div className="@container w-full">
      <div className="grid @2xl:grid-cols-3 @md:grid-cols-2 gap-x-6 gap-y-10">
        {articles.map((article) => (
          <ArticleCard
            key={article.id}
            article={article}
            // Without a picture it draws one from the article's id, as the last card does.
            media={
              article.scene && (
                <ArticleMedia>
                  <SamplePicture scene={article.scene} label="" />
                </ArticleMedia>
              )
            }
          />
        ))}
      </div>
    </div>
  );
}
