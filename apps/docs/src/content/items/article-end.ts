import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "article-end",
  category: "website-templates",
  family: "article",
  title: "Article: Ending",
  description:
    'Topics, sharing, a short "Was this useful?" and the way to the piece before and after.',
  keywords: ["blog", "feedback", "share", "tags", "previous", "next", "case study", "docs page"],
  makeItYours: [
    {
      text: "Hand over the id of the piece as `article`: the answers go with it, and this browser asks once for each piece.",
      code: '<ArticleEnd article="varnish" topics={topics} older={older} newer={null} />',
    },
    {
      text: "The answers are for you to store: `send` in `article-end-question.tsx` gets each of them, and does nothing until you write it. The first press counts, and what somebody writes after a No comes with the same `id`.",
      code: 'await fetch("/api/feedback", { method: "POST", body: JSON.stringify(answer) });',
    },
    {
      text: "It ends a project of a portfolio as well: without topics, with the projects before and after, and `question={false}`.",
      code: '<ArticleEnd topics={[]} question={false} labels={{ more: "More projects" }} />',
    },
  ],
  accessibility:
    "The question is a group of two radio buttons, and the thanks are said by a screen reader. After a No the text box takes nobody's focus: it stands there for those who want it. The two links are a landmark with a name, and say older and newer in words.",
} as const satisfies Item;
