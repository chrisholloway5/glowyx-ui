import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "article-header",
  category: "website-templates",
  family: "article",
  title: "Article Opening",
  description: "Topic, title, summary, byline and picture: the top of an article in four layouts.",
  keywords: [
    "article header",
    "blog post header",
    "byline",
    "post title",
    "featured image",
    "cover image",
    "reading time",
  ],
  makeItYours: [
    {
      text: "Pass an `article` as your blog has it: title, summary, topics, authors, days and the number of words. The time to read is worked out from the words. A change shows from more than a day after the first day on.",
      code: '<ArticleHeader article={post} picture={<img src={post.picture} alt={post.pictureAlt} width={1600} height={1067} fetchPriority="high" />} portraits={null} />',
    },
    {
      text: "`look` is `start`, in the column that the text below stands in, `centered`, as wide as the page, `split`, with a tall picture beside the words, or `cover`, with the words on the picture.",
      code: '<ArticleHeader look="cover" />',
    },
    {
      text: 'The picture is the largest thing in the window. Give it its `width` and `height` and `fetchPriority="high"`, and never `loading="lazy"`. A film goes there as well.',
    },
    {
      text: "The size of the title follows its length, so a title of twenty words fits on a phone. Nothing is cut.",
    },
    {
      text: 'Put the text below into Prose in a Section with `width="sm"`, and Article End after it.',
    },
  ],
  accessibility:
    "The title is the page's `h1`. If the page has one already, pass `headingLevel={2}`. The days are marked as dates, so a machine reads them too. On a cover the words have a dark ground of their own that is there under every picture, a white one too. On a phone a title of more than ten words stands below the picture and not on it. Portraits are for the eye only, as the names stand beside them.",
} as const satisfies Item;
