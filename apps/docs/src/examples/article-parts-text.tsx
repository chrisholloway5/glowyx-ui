import { type Article, ArticleCard } from "glowyx-ui";

const releases = { id: "releases", name: "Releases", href: "#releases" };
const guides = { id: "guides", name: "Guides", href: "#guides" };

const articles: readonly Article[] = [
  {
    id: "shared-views",
    href: "#shared-views",
    title: "Views that a whole team shares",
    summary: "Save the filters you use every morning, and send them to the others as a link.",
    topics: [releases],
    authors: [],
    published: "2026-06-18",
    words: 410,
  },
  {
    id: "moving-a-year",
    href: "#moving-a-year",
    title: "Moving a year of records in one afternoon",
    summary:
      "Which columns to bring, which to leave, and why the first import should have ten rows in it.",
    topics: [guides],
    authors: [],
    published: "2026-06-03",
    words: 1380,
  },
];

export default function ArticlePartsText() {
  return (
    <ul className="w-full max-w-xl divide-y">
      {articles.map((article) => (
        <li key={article.id} className="py-6 last:pb-0 first:pt-0">
          <ArticleCard
            article={article}
            layout="text"
            show={["topic", "summary", "date", "time"]}
          />
        </li>
      ))}
    </ul>
  );
}
