import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "article-related",
  category: "website-templates",
  family: "article",
  title: "Article: Read Next",
  description:
    "What to read after an article, chosen by subject and series, with the reason beside it.",
  keywords: ["related posts", "read next", "recommended", "more articles", "series", "blog"],
  makeItYours: [
    {
      text: "Pass the article that people have just read and all your pieces. Those that share its subjects or its series are chosen, and never the article itself.",
      code: "<ArticleRelated article={article} pieces={articles} />",
    },
    {
      text: "Ids in `picks` come first, in your order. Ids in `exclude` never come: those that stand on the page already.",
    },
    {
      text: '`look="one"` shows only the best piece, over the whole width, and `look="text"` four titles without a picture.',
    },
    {
      text: "Fewer stand there when fewer fit, and nothing random fills the place. With none at all it leads to the subject.",
    },
    {
      text: "Give a piece your own `media`, such as your framework's image, or its address in `picture`.",
    },
  ],
  accessibility:
    "A region with a heading, outside of the article. Each piece is an article with a heading and one link, and the whole card can be pressed. The reason is text after the title, and stands above it on the screen. The pictures say nothing that the title doesn't, so they are hidden.",
} as const satisfies Item;
