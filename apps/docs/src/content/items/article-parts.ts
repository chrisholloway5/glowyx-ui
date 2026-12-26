import type {
  ArticleBylineOwnProps,
  ArticleCardOwnProps,
  ArticleDateOwnProps,
  ArticleMediaOwnProps,
  ArticleSummaryOwnProps,
  ArticleTitleOwnProps,
  ArticleTopicsOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const locale = {
  type: "Intl.LocalesArgument",
  default: '"en-US"',
  description: "The language that dates and lists of names are written in.",
} as const;

const timeZone = {
  type: "string",
  default: '"UTC"',
  description: "The site's zone, such as Europe/Vienna: a moment is on another day elsewhere.",
} as const;

const labels = {
  type: "Partial<ArticleLabels>",
  default: "in English",
  description: "The words that the parts write themselves: minutes, updated, others and so on.",
} as const;

const article = {
  type: "Article",
  default: "that of the card",
  description: "The article it is about, outside of a card.",
} as const;

const cardProps: PropDocs<ArticleCardOwnProps> = {
  article: {
    type: "Article",
    required: true,
    description:
      "What it draws: id, href, title, summary, topics, authors, published and, if there is one, picture.",
  },
  layout: {
    type: '"top" | "start" | "row" | "text"',
    default: '"top"',
    description:
      "Where the picture is: above, or beside the text once the card is 32rem wide, or small beside it at any width. text has none.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md", and "sm" in a row',
    description: "The size of the title, and of the picture in a row.",
  },
  show: {
    type: 'readonly ("topic" | "summary" | "authors" | "date" | "time")[]',
    default: "all but time, and in a row date alone",
    description: "What stands in it besides the title.",
  },
  media: {
    type: "ReactNode",
    description: "An ArticleMedia of your own in place of the article's picture.",
  },
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    default: "one below the title of its Section, else 3",
    description: "The level of its title.",
  },
  cover: {
    type: "boolean",
    default: "true",
    description:
      "The whole card opens the article. Without it only the title does, and people can select the text.",
  },
  locale,
  timeZone,
  labels,
};

const mediaProps: PropDocs<ArticleMediaOwnProps> = {
  article,
  ratio: {
    type: '"16/9" | "3/2" | "1/1"',
    default: '"3/2", and "1/1" in a row',
    description: "The shape of the box, which any picture fills.",
  },
  priority: {
    type: "boolean",
    default: "false",
    description: "Loads the article's picture at once. For the first of a page.",
  },
};

const titleProps: PropDocs<ArticleTitleOwnProps> = {
  article,
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    default: "that of the card",
    description: "The level of the heading.",
  },
  lines: {
    type: "1 | 2 | 3 | 4",
    description: "Cuts it after so many lines. By default it isn't cut.",
  },
};

const summaryProps: PropDocs<ArticleSummaryOwnProps> = {
  article,
  lines: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "Cuts it after so many lines.",
  },
};

const topicsProps: PropDocs<ArticleTopicsOwnProps> = {
  topics: {
    type: "readonly Topic[]",
    default: "those of the card's article",
    description: "Each has an id, a name and an href.",
  },
  look: {
    type: '"text" | "tags"',
    default: '"text"',
    description: "Words in the brand's colour, or tags.",
  },
  max: { type: "number", description: "How many are shown." },
  label: { type: "string", default: '"Topics"', description: "The name of the list." },
};

const bylineProps: PropDocs<ArticleBylineOwnProps> = {
  authors: {
    type: "readonly Author[]",
    default: "those of the card's article",
    description:
      "Each with an id, a name, and an href and a picture if there are. Four or more become two names and the number of the others.",
  },
  published: {
    type: "string | null",
    default: "that of the card's article",
    description: "A day, or a moment with its zone. null leaves it out.",
  },
  updated: {
    type: "string | null",
    description: "When it was changed. It is written if that is more than a day later.",
  },
  minutes: {
    type: "number",
    description: "How long it takes to read. readingMinutes works it out.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"sm"',
    description: "One line, or portraits with the names above the rest.",
  },
  portraits: {
    type: "ReactNode",
    description: "Avatars of your own in place of the authors' pictures.",
  },
  locale,
  timeZone,
  labels,
};

const dateProps: PropDocs<ArticleDateOwnProps> = {
  value: {
    type: "string",
    default: "when the card's article was published",
    description: 'A day, "2026-03-01", or a moment with its zone, "2026-03-01T22:30:00Z".',
  },
  relative: {
    type: "boolean",
    default: "false",
    description: "Writes 3 days ago for as long as that is less than a week.",
  },
  locale,
  timeZone,
};

export default {
  kind: "component",
  id: "article-parts",
  title: "Article Parts",
  description: "The card, the byline and the topics that every blog list and article shares.",
  category: "data-display",
  keywords: ["blog", "post", "article card", "news", "byline", "author", "teaser", "magazine"],
  imports: ["ArticleCard"],
  usage: `const article = {
  id: "two-new-planks",
  href: "/journal/two-new-planks",
  title: "Two new planks",
  summary: "Larch, a steam box, and four minutes to bend each plank.",
  topics: [{ id: "boats", name: "Boats", href: "/journal/boats" }],
  authors: [{ id: "ines", name: "Ines Farrow" }],
  published: "2026-04-09",
  picture: "/journal/planks.jpg",
};

export function Latest() {
  return <ArticleCard article={article} />;
}`,
  examples: [
    "article-parts-basic",
    "article-parts-beside",
    "article-parts-side-column",
    "article-parts-text",
    "article-parts-byline",
  ],
  exampleTitles: {
    "article-parts-beside": "Picture beside the text",
    "article-parts-text": "Without pictures",
    "article-parts-byline": "At the head of an article",
  },
  notes: [
    {
      id: "pictures",
      title: "Pictures",
      text: "An article's `picture` is the address of a file. For the image of your framework, put it in an `ArticleMedia` and pass that as `media`: it fills the box, whatever its own shape is. An article without a picture gets a drawing made from its `id`, which is always the same one.",
      code: '<ArticleCard\n  article={article}\n  media={\n    <ArticleMedia ratio="16/9">\n      <Image src={article.picture} alt="" fill />\n    </ArticleMedia>\n  }\n/>',
    },
    {
      id: "your-own-order",
      title: "An order of your own",
      text: "Children take the place of the text. Keep the title first, so that people who go from heading to heading miss nothing, and move what should stand above it with `order-first`.",
      code: '<ArticleCard article={article}>\n  <ArticleTitle />\n  <ArticleTopics className="order-first mb-2" />\n  <ArticleByline className="mt-3" minutes={6} />\n</ArticleCard>',
    },
    {
      id: "the-data",
      title: "The data",
      text: "The package has the small sums of a blog too: `sortArticles`, `groupArticles` by year, month or letter, `relatedArticles`, `neighbours` and `readingMinutes`.",
    },
  ],
  props: [
    { component: "ArticleCard", rows: cardProps, inherits: partsNote },
    { component: "ArticleMedia", rows: mediaProps },
    { component: "ArticleTitle", rows: titleProps },
    { component: "ArticleSummary", rows: summaryProps },
    { component: "ArticleTopics", rows: topicsProps },
    { component: "ArticleByline", rows: bylineProps },
    { component: "ArticleDate", rows: dateProps },
  ],
  variants: {
    axes: {
      layout: ["top", "start", "row", "text"],
      size: ["sm", "md", "lg"],
    },
  },
  panel: {
    stage: "wide",
    // A part within a prop of another: the code of the panel can write only one of the two.
    controls: { ArticleMedia: { ratio: false, priority: false }, ArticleCard: { timeZone: false } },
  },
  accessibility:
    "A card is an `article` whose heading comes first, and the picture after it, though the eye sees the picture first. The one link to the article is in the heading and covers the card, so a middle click, a drag and the keyboard work as with any link, and a screen reader reads a title, not the whole card. Links to a topic or an author lie above it. The price is that text under the cover can't be selected with a mouse: `cover={false}` gives that back. The picture is decoration unless the article has a `pictureAlt`. The dots between facts are drawn and aren't read.",
  size: {
    limit: 5400,
    why: "It is eight parts that only make sense together: a list of articles needs all of them.",
  },
  variables: [
    {
      name: "--glowyx-article-parts-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of the pictures.",
      part: "article-media",
    },
  ],
} as const satisfies Item;
