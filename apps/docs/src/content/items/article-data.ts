import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "article-data",
  title: "Article Data",
  description:
    "The shape of an article and the small sums blogs need: order, time to read, related.",
  exports: [
    "Article",
    "ArticleGroup",
    "ArticleOptions",
    "Author",
    "ReadingMinutesOptions",
    "Topic",
    "articleDay",
    "formatArticleDate",
    "groupArticles",
    "neighbours",
    "readingMinutes",
    "relatedArticles",
    "sortArticles",
  ],
} as const satisfies Item;
