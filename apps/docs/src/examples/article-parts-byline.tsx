import {
  type Article,
  ArticleByline,
  ArticleTopics,
  Avatar,
  Heading,
  readingMinutes,
  SamplePortrait,
} from "glowyx-ui";

const article: Article = {
  id: "first-winter",
  href: "#first-winter",
  title: "The first winter of a rooftop garden",
  summary: "",
  topics: [
    { id: "gardens", name: "Gardens", href: "#gardens" },
    { id: "city", name: "City", href: "#city" },
  ],
  authors: [
    { id: "mei", name: "Mei Tanaka", href: "#mei-tanaka" },
    { id: "jonas", name: "Jonas Birk", href: "#jonas-birk" },
  ],
  published: "2026-02-11",
  updated: "2026-03-30",
  words: 2140,
};

export default function ArticlePartsByline() {
  return (
    <header className="w-full max-w-xl">
      <ArticleTopics topics={article.topics} look="tags" />
      <Heading level={2} size="display-sm" className="mt-4">
        {article.title}
      </Heading>
      <ArticleByline
        className="mt-6"
        size="md"
        authors={article.authors}
        published={article.published}
        updated={article.updated}
        minutes={readingMinutes(article.words ?? 0)}
        portraits={article.authors.map(({ id, name }) => (
          <Avatar key={id}>
            <SamplePortrait seed={name} crop="head" />
          </Avatar>
        ))}
      />
    </header>
  );
}
