import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "blog-author",
  category: "website-templates",
  family: "blog-pages",
  title: "Author: Page",
  description:
    "One writer with a picture, a few words, what they are on, and everything they wrote.",
  keywords: ["author page", "writer", "byline", "contributor", "profile", "columnist"],
  makeItYours: [
    {
      text: "Pass the person and every piece with their name on it. How many there are and since when is counted from the list.",
      code: "<BlogAuthor person={ines} pieces={articles.filter(isByInes)} />",
    },
    {
      text: "The newest five have a picture and a summary, `first` sets another number. All older ones have one line each, so nobody turns pages.",
    },
    {
      text: "Somebody who has left keeps the page, as every piece leads to it. Give the month in `until`: the ways to reach them go, and so does what they were working on.",
    },
    {
      text: "`desk` is one sentence on what comes next, and `feed` the address of their own feed. Both can be left out.",
    },
    {
      text: "The subject that somebody chooses stands in the address as `topic`, and Back takes it away again.",
    },
  ],
  accessibility:
    "The name is the page's `h1`. Newest and older pieces are two headings with a list below each. A long text about the person folds under a button that says whose it is, and is in the page all the same. The links to reach somebody have the name in theirs. The subjects are radio buttons with the number of pieces.",
} as const satisfies Item;
