import { type Article, ArticleCard, ArticleMedia, SamplePicture } from "glowyx-ui";

const article: Article = {
  id: "what-the-kitchen-throws-away",
  href: "#what-the-kitchen-throws-away",
  title: "What a small kitchen throws away in a week",
  summary:
    "We put every peel, crust and lid on the scales before it went into the bin. Most of it was bread, and most of the bread was ordered on a Thursday.",
  topics: [{ id: "kitchen", name: "Kitchen", href: "#kitchen" }],
  authors: [{ id: "amara", name: "Amara Osei", href: "#amara-osei" }],
  published: "2026-05-12",
  words: 1620,
};

export default function ArticlePartsBeside() {
  return (
    <ArticleCard
      article={article}
      layout="start"
      size="lg"
      show={["topic", "summary", "authors", "date", "time"]}
      media={
        <ArticleMedia priority>
          <SamplePicture scene="dish" seed={2} label="" />
        </ArticleMedia>
      }
    />
  );
}
