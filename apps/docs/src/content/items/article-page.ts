import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "article-page",
  category: "website-templates",
  family: "blog-pages",
  title: "Article: Whole Page",
  description: "A long read from its title to the next part, with contents, notes and corrections.",
  keywords: ["article page", "blog post", "long read", "essay", "story", "footnotes", "mdx"],
  makeItYours: [
    {
      text: "The text stands in `article-page-data.tsx` by its headings, and the contents beside it come from the same list. Each part may hold whatever Prose sets, and every component. The words around it are in `article-page-words.ts`.",
    },
    {
      text: "A text from MDX or a CMS goes in as children. Pass its headings as `contents`, so that the list is there before the script is. With an `article` of your own nothing of the sample is left: pass the picture, the corrections and the parts before and after it, too.",
      code: "<ArticlePage article={post} contents={post.headings}>\n  <Post />\n</ArticlePage>",
    },
    {
      text: "With fewer than three headings there are no contents, and the text moves to the middle.",
    },
    {
      text: 'A figure with `width="wide"` reaches into the margin where the side notes stand.',
    },
    {
      text: "`corrections` says what had to be put right, and when. A link beside the title leads to it.",
    },
    {
      text: "Publication Header has a line of its own for how far one has read. Under it, turn this one off.",
      code: "<ArticlePage progress={false} />",
    },
    {
      text: "Who wrote it stands below the title, with links to them. Below the page, Article: About the Author takes the same `authors` and says more about them, and Article: Read Next comes after that.",
      code: "<ArticlePage article={post} />\n<ArticleAuthor authors={post.authors} checker={null} />",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Moves through the contents, the links and the notes in the text." },
    { keys: "Enter", action: "Opens a footnote where it stands, or goes to a part of the text." },
    { keys: "Escape", action: "Closes the footnote or the contents on a phone." },
  ],
  accessibility:
    "One article with the title as its `h1`, and no level left out below it. The contents are a navigation with a name. Footnotes are links there and back, a table that is too wide can be scrolled with the keys, and the line on top is decoration. On paper the contents and the buttons are gone, and links show their addresses.",
} as const satisfies Item;
