import type { ProseOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<ProseOwnProps> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Text of 14, 16 or 18 pixels. Headings, code and tables go with it.",
  },
  spacing: {
    type: '"tight" | "normal" | "roomy"',
    default: '"normal"',
    description: "The room between paragraphs, headings and lists. Tight is for a chat.",
  },
  measure: {
    type: '"narrow" | "normal" | "wide" | "none"',
    default: '"normal"',
    description:
      "How long a line may get: 45, 65 or 85 times the width of a zero, or as long as there is room.",
  },
  headings: {
    type: '"heading" | "inherit"',
    default: '"heading"',
    description: "The face of the headings: the theme's for headings, or that of the text.",
  },
  divider: {
    type: '"line" | "ornament" | "space"',
    default: '"line"',
    description:
      "What an `hr` looks like, which marks a change of scene: a line, three dots, or room alone.",
  },
  numbered: {
    type: "boolean",
    default: "false",
    description: "Counts the `h2` and `h3`: 1, 1.1, 1.2, 2.",
  },
  hyphens: {
    type: "boolean",
    description:
      "Breaks long words with a hyphen, where the browser knows the language. Default: as `--glowyx-text-hyphens` says, which the language styles set.",
  },
  html: {
    type: "string",
    description: "A text that is HTML already, in place of children. It needs `trusted`.",
  },
  trusted: {
    type: "boolean",
    default: "false",
    description:
      "Says that nobody else can put anything into `html`, or that it has been cleaned. Without it nothing is drawn.",
  },
};

export default {
  kind: "component",
  id: "prose",
  title: "Prose",
  description: "Styles a whole text from Markdown or a CMS, and leaves components inside it alone.",
  category: "typography",
  keywords: ["Markdown", "article", "rich text", "MDX", "blog post", "CMS", "typeset", "HTML"],
  imports: ["Prose"],
  usage:
    "<Prose>\n  <h2>Planting garlic</h2>\n  <p>Garlic wants a cold winter behind it.</p>\n</Prose>",
  examples: [
    "prose-basic",
    "prose-elements",
    "prose-with-components",
    "prose-chat-message",
    "prose-numbered",
    "prose-from-a-cms",
  ],
  exampleTitles: {
    "prose-elements": "Every element once",
    "prose-with-components": "With a chart and a button in it",
    "prose-chat-message": "In a chat",
    "prose-numbered": "Numbered headings, and dots for a line",
    "prose-from-a-cms": "HTML from a CMS",
  },
  props: [
    {
      component: "Prose",
      rows: { ...ownProps, render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
    {
      component: "ProseSkip",
      rows: { render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
  ],
  // It has a line and headings of two levels, which the first one hasn't.
  panel: { example: "prose-numbered", stage: "wide", controls: { Prose: { trusted: false } } },
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      spacing: ["tight", "normal", "roomy"],
      headings: ["heading", "inherit"],
      divider: ["line", "ornament", "space"],
    },
  },
  notes: [
    {
      id: "markdown",
      title: "With Markdown",
      text: "Put what your Markdown engine draws into it. That can be elements, as MDX gives them, or a string of HTML in `html`. Task lists and footnotes look right as the usual engines write them.",
      code: "<Prose render={<article />}>\n  <Post />\n</Prose>",
    },
    {
      id: "components",
      title: "What it leaves alone",
      text: "Our components have a `data-slot`. Prose gives them room as a part of the text, and touches neither them nor anything in them. Put `ProseSkip` around other things that should stay as they are, or give them a `data-slot` yourself.",
    },
    {
      id: "your-own-looks",
      title: "Change one element",
      text: "A class on an element always wins over Prose. So does a rule of your own that names a class. The three variables below change the text as a whole, on a Prose or on anything around it.",
      code: '<Prose className="[&_h2]:text-primary">\n  <h2>Low water</h2>\n  <p className="text-sm">Times are in UTC.</p>\n</Prose>',
    },
    {
      id: "strangers",
      title: "HTML from other people",
      text: "HTML can run scripts, so `html` draws nothing until `trusted` stands beside it. Say so only for what your own people wrote, or for what a sanitizer has cleaned on the server. Children need no such word: React writes them as text.",
    },
    {
      id: "nested",
      title: "One text in another",
      text: "A Prose can stand right in another one and then has its own size and spacing. In a component inside a Prose it doesn't work: end the outer one before the component, and begin again after it.",
    },
  ],
  variables: [
    {
      name: "--glowyx-prose-size",
      default: "var(--glowyx-text-body-size, var(--glowyx-size-lg, 1rem))",
      description: "The size of the text at size md. The other two sizes are 7/8 and 9/8 of it.",
    },
    {
      name: "--glowyx-prose-line",
      type: "number",
      default: "1.7",
      description: "The line height, as a multiple of the size.",
    },
    {
      name: "--glowyx-prose-flow",
      default: "1.15em",
      description: "The room above a paragraph. The room around headings and lists follows it.",
    },
  ],
  accessibility:
    "It only styles: the headings, their order and the names of pictures are the author's. Links are underlined, so nobody has to tell them by their colour. A long line of code scrolls in its own box, which has no name and can't be reached with Tab in every browser: for code that people have to read to the end take Code Block. A bare table has no box to scroll in: on a phone its cells wrap and then break words. For a wide one take Table. On paper the text is black, and links to other sites have their address behind them.",
} as const satisfies Item;
