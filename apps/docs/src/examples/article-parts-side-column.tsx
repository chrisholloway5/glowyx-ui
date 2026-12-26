import { type Article, ArticleCard, ArticleMedia, Heading, SamplePicture } from "glowyx-ui";

const common = { summary: "", topics: [], authors: [] };

const articles: readonly (Article & { scene: "gym" | "instrument" | "facade" })[] = [
  {
    ...common,
    id: "quiet-hours",
    href: "#quiet-hours",
    title: "The gym that opened two hours earlier",
    published: "2026-06-02",
    scene: "gym",
  },
  {
    ...common,
    id: "cello",
    href: "#cello",
    title: "Learning the cello at sixty",
    published: "2026-05-21",
    kind: "sound",
    scene: "instrument",
  },
  {
    ...common,
    id: "one-front-door",
    href: "#one-front-door",
    title: "Four flats, one front door",
    published: "2026-05-04",
    scene: "facade",
  },
];

export default function ArticlePartsSideColumn() {
  return (
    <aside className="w-full max-w-xs" aria-labelledby="most-read">
      <Heading level={2} size="title-sm" id="most-read">
        Most read
      </Heading>
      <div className="mt-4 grid gap-5">
        {articles.map((article) => (
          <ArticleCard
            key={article.id}
            article={article}
            layout="row"
            media={
              <ArticleMedia>
                <SamplePicture scene={article.scene} label="" />
              </ArticleMedia>
            }
          />
        ))}
      </div>
    </aside>
  );
}
