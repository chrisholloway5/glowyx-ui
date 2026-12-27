import type { PullQuoteOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const pullQuoteProps: PropDocs<PullQuoteOwnProps> = {
  side: {
    type: '"none" | "start" | "end" | "wide"',
    default: '"none"',
    description:
      "Where it stands: across the column, at a side with the text flowing around it, or reaching out of the column on both sides. In a container under 40rem a quote at a side stands across as well.",
  },
  size: {
    type: '"md" | "lg" | "xl"',
    default: '"md"',
    description:
      "Its size, from the type scale. At a side it is one step smaller, and with more than 140 characters one more.",
  },
  variant: {
    type: '"plain" | "lines" | "bar" | "mark"',
    default: '"plain"',
    description:
      "What marks it: nothing but its size, lines above and below, a bar at its start, or a large quotation mark behind the first word.",
  },
  repeats: {
    type: "boolean",
    default: "true",
    description:
      "Whether the sentence also stands in the text. Screen readers, search engines and the clipboard then leave the pull quote out.",
  },
  source: {
    type: "ReactNode",
    description:
      "Who said it, or where. Drawn with repeats={false} only: a sentence from the text has its source there.",
  },
  label: {
    type: "string",
    default: '"Quote"',
    description: "What a screen reader calls it with repeats={false}. Translate it with your page.",
  },
};

export default {
  kind: "component",
  id: "pull-quote",
  title: "Pull Quote",
  description: "Lifts a sentence out of an article and shows it large beside the text.",
  category: "typography",
  keywords: ["quote", "article", "magazine", "aside", "callout", "highlight", "editorial"],
  imports: ["PullQuote"],
  usage:
    'export function Article() {\n  return (\n    <article className="flow-root">\n      <p>We bake less, and nobody goes home without bread, she says.</p>\n      <PullQuote side="end">We bake less, and nobody goes home without bread.</PullQuote>\n      <p>The list of twenty loaves became a list of five.</p>\n    </article>\n  );\n}',
  examples: [
    "pull-quote-basic",
    "pull-quote-beside",
    "pull-quote-looks",
    "pull-quote-wide",
    "pull-quote-own",
  ],
  notes: [
    {
      id: "repeats",
      title: "A sentence that comes twice",
      text: "A pull quote usually repeats its article. Read aloud, it would come twice and break into the middle of a thought, so by default it is hidden from screen readers and search engines, and selecting the text leaves it out. For words that stand nowhere else set `repeats={false}`: it is then an ordinary part of the page, and takes a `source`. Put a link into a quote only with `repeats={false}`, since nothing in a hidden one can be pressed.",
    },
    {
      id: "flowing-around",
      title: "Text around it",
      text: "`start` and `end` float, so they need ordinary paragraphs around them: in a flex or grid container nothing flows. Put the quote before the paragraph that should stand beside it, and `flow-root` on the article, so that a quote near its end doesn't hang out below.",
    },
    {
      id: "wide",
      title: "Wider than the column",
      text: "`wide` takes up to 5rem on each side, but never more than half of what is free around the column, less a margin. It measures against the nearest container, or the window when there is none, and takes the column to be in the middle. Next to a sidebar put `@container` on the part of the page that the article has for itself.",
    },
    {
      id: "blockquote",
      title: "Quotes in the text",
      text: "This is for a sentence that is lifted out of the text. What the article quotes from somebody else belongs in a `blockquote`.",
    },
  ],
  props: [{ component: "PullQuote", rows: pullQuoteProps, inherits: renderNote("div") }],
  variants: {
    axes: {
      side: ["none", "start", "end", "wide"],
      variant: ["plain", "lines", "bar", "mark"],
      size: ["md", "lg", "xl"],
    },
  },
  accessibility:
    "With repeats, the default, it is aria-hidden and inert: nothing in it is read, focused or found by the browser's search, which finds the sentence in the text. With repeats={false} it is a complementary landmark named by label. The large quotation mark is decorative. The text has the colour of the page's text in every look and size.",
  variables: [
    {
      name: "--glowyx-pull-quote-line",
      default: "2px",
      description: "How thick the line is.",
    },
    {
      name: "--glowyx-pull-quote-fill",
      type: "color",
      default: "var(--primary)",
      description: "The line, or the large mark behind the words, which is much paler.",
      part: ["pull-quote", "pull-quote-mark"],
    },
    {
      name: "--glowyx-pull-quote-width",
      default: "44%",
      description:
        "The least width at a side of a wide column. In a narrow one it takes the whole.",
    },
  ],
} as const satisfies Item;
