import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "article-author",
  title: "Article: About the Author",
  description: "Who wrote this: a face, a few lines, their website and what else they wrote.",
  category: "website-templates",
  family: "article",
  keywords: [
    "blog",
    "author box",
    "bio",
    "guest post",
    "reviewed by",
    "fact check",
    "contributors",
  ],
  makeItYours: [
    {
      text: "Hand over the `authors` of the piece, one to three. An `Author` of your articles will do as it is, and `links` with a `kind` get an icon. Keep one record for each person, so that every piece says the same.",
      code: "<ArticleAuthor authors={article.authors} checker={null} />",
    },
    {
      text: "Health, money, law: say in `checker` who has read it with what training, and when. It shows only with a name, a role and a date.",
      code: '<ArticleAuthor\n  authors={article.authors}\n  checker={{ name: "Marta Kovač", role: "Master boatbuilder", date: "2026-04-09" }}\n/>',
    },
    {
      text: "Somebody without a text, links or articles gets one line with the name and the role. A site with one author doesn't need this box: the line under the title says it.",
    },
  ],
  accessibility:
    "It is an aside with its title as the name, so that it can be passed over. Its heading is a level below the article's title, and each name one below that. A link says whose website it is, and the list of pieces is named after the person. Put it after the article, not into it.",
} as const satisfies Item;
