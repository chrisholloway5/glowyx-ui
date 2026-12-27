import { type Article, ArticleCard, ArticleMedia, SamplePicture } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type articleParts from "../content/items/article-parts.ts";

const article: Article = {
  id: "two-new-planks",
  href: "#two-new-planks",
  title: "Two new planks",
  summary: "Larch, a steam box, and four minutes to bend each.",
  topics: [{ id: "boats", name: "Boats", href: "#boats" }],
  authors: [],
  published: "2026-04-09",
};

export default function ArticlePartsVariant({ layout, size }: CombinationOf<typeof articleParts>) {
  return (
    <div className={layout === "start" ? "w-[34rem] max-w-full" : "w-64 max-w-full"}>
      <ArticleCard
        article={article}
        layout={layout}
        size={size}
        media={
          <ArticleMedia>
            <SamplePicture scene="workshop" label="" />
          </ArticleMedia>
        }
      />
    </div>
  );
}
