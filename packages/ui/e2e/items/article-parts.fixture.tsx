import {
  ArticleByline,
  ArticleCard,
  ArticleMeta,
  ArticleTopics,
} from "../../src/components/ui/article-parts.js";
import type { Article } from "../../src/lib/article-data.js";

const article: Article = {
  id: "drying-a-hull",
  href: "#drying-a-hull",
  title: "Drying a hull slowly enough that nothing splits, and what the long wait teaches",
  summary:
    "A boat that has stood dry for thirty years needs water before it needs anything else, and then it needs to lose that water again. We weighed one loose board every Sunday from October to February.",
  topics: [
    { id: "boats", name: "Boats", href: "#boats" },
    { id: "wood", name: "Wood", href: "#wood" },
  ],
  authors: [
    { id: "ines", name: "Ines Farrow", href: "#ines" },
    { id: "marta", name: "Marta Lind", href: "#marta" },
  ],
  published: "2026-03-15",
  updated: "2026-04-02",
  words: 2530,
};
const short: Article = {
  ...article,
  id: "planks",
  href: "#planks",
  title: "Two new planks",
  summary: "Larch.",
  authors: [],
};

export function Grid() {
  return (
    <div className="glowyx grid w-full max-w-3xl grid-cols-2 gap-6">
      <ArticleCard article={article} data-testid="long" />
      <ArticleCard article={short} data-testid="short" />
    </div>
  );
}

export function Facts() {
  return (
    <div className="glowyx grid gap-8">
      {[420, 260, 180, 120].map((width) => (
        <div key={width} style={{ width }}>
          <ArticleMeta data-testid="facts">
            <a href="#ines">Ines Farrow</a>
            <span>Mar 15, 2026</span>
            <span>Updated Apr 2, 2026</span>
            <span>11 min read</span>
          </ArticleMeta>
        </div>
      ))}
    </div>
  );
}

export function Beside() {
  return (
    <div className="glowyx grid w-full gap-8">
      <ArticleCard article={article} layout="start" size="lg" data-testid="wide" />
      <div className="glowyx w-72">
        <ArticleCard article={article} layout="start" data-testid="narrow" />
      </div>
      <div className="glowyx w-72">
        <ArticleCard article={article} layout="row" data-testid="row" />
      </div>
      <ArticleByline
        size="md"
        authors={article.authors}
        published={article.published}
        updated={article.updated}
        minutes={11}
      />
      <ArticleTopics topics={article.topics} look="tags" />
    </div>
  );
}
