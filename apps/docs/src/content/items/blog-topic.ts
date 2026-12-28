import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "blog-topic",
  category: "website-templates",
  family: "blog-pages",
  title: "Blog: Topic Page",
  description:
    "Everything on one subject: what it is about, where to begin, its parts, then the rest.",
  keywords: ["topic page", "category page", "tag page", "pillar page", "hub", "reading list"],
  makeItYours: [
    {
      text: "Pass everything on the subject as `pieces`. `picks` and `parts` name some of them by their ids, in the order to read them in, and the rest follows by date.",
    },
    {
      text: "Each piece stands on the page once, also if you name it twice, and the count at the top is that of the whole subject.",
    },
    {
      text: "With fewer than six pieces, or without picks and parts, there is one list.",
    },
    {
      text: "Pages are links to addresses of your own, and only the first has the introduction, the picks and the parts.",
      code: '<BlogTopic page={2} home="/topics/boats" pageHref="/topics/boats/{page}" />',
    },
    {
      text: "`follow` says what comes by email and how often. Its button is a link to your own form, and `null` leaves it out.",
    },
  ],
  accessibility:
    "The subject is the page's `h1`, each part an `h2` with a list. What to begin with is an ordered list, and so are parts that follow on from each other. The way to this page and the pages of the list are navigations with names. A long introduction folds under a button and stays in the page.",
} as const satisfies Item;
