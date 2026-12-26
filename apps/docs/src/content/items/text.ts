import type { TextOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const textProps: PropDocs<TextOwnProps> = {
  size: {
    type: '"lead" | "body-lg" | "body" | "body-sm" | "label" | "caption" | "eyebrow"',
    description:
      "A text style: its size with the line height, letter spacing and weight that belong to it. Without one it has those of the text around it.",
  },
  weight: {
    type: '"normal" | "medium" | "semibold" | "bold"',
    description: "Instead of the weight that belongs to size.",
  },
  tone: {
    type: '"default" | "muted" | "primary" | "success" | "warning" | "error" | "inherit"',
    description:
      "The colour. By default muted for lead and eyebrow, and the colour around it for the others. inherit is for a lead on a filled surface.",
  },
  align: {
    type: '"start" | "center" | "end"',
    description:
      "By default as the text around it. Together with measure, the box itself moves to that side too.",
  },
  wrap: {
    type: '"wrap" | "balance" | "pretty" | "nowrap"',
    description:
      "Where lines break. By default pretty for lead and body text, which leaves no word alone on the last line.",
  },
  numbers: {
    type: '"tabular" | "oldstyle"',
    description:
      "tabular figures are all of one width, for columns. oldstyle ones have tails, for running text. A font without them keeps its own.",
  },
  lines: {
    type: "number",
    description: "Cuts the text after so many lines, for the eye only.",
  },
  measure: {
    type: '"narrow" | "normal" | "wide" | number',
    description:
      "The longest a line may get: 45, 65 or 80 characters, or a number of your own, counted in the width of the figure 0.",
  },
  isolate: {
    type: "boolean",
    default: "false",
    description:
      "For what people have typed, such as a name: it runs in its own direction and leaves the words around it in order.",
  },
};

export default {
  kind: "component",
  id: "text",
  title: "Text",
  description: "A paragraph, line or word in one of the theme's text styles and tones.",
  category: "typography",
  keywords: ["paragraph", "body", "lead", "caption", "label", "eyebrow", "muted", "typography"],
  imports: ["Text"],
  usage:
    'export function Renewal() {\n  return (\n    <Text size="body-sm" tone="muted">\n      Renews in May\n    </Text>\n  );\n}',
  examples: ["text-styles", "text-figures", "text-two-lines", "text-names", "text-in-the-middle"],
  exampleTitles: {
    "text-figures": "A column of figures",
    "text-names": "Names in any direction",
    "text-in-the-middle": "In the middle, on a filled surface",
  },
  notes: [
    {
      id: "which-element",
      title: "Which element",
      text: "It is a paragraph. For words inside a sentence pass `render={<span />}`. A paragraph can't hold a list, a `div` or another paragraph: the browser ends it there, and React complains of a page that isn't what it wrote. Pass `render={<div />}` for those. In development the console says so when it sees one.",
      code: '<Text render={<div />} size="body-sm">\n  <ul>…</ul>\n</Text>',
    },
    {
      id: "cut-text",
      title: "Text that is cut",
      text: "`lines` is for a preview whose whole text stands elsewhere, such as on the page a card leads to. It adds no tooltip, which only a mouse would find. For text that people have to read right here take Show More, and for one long line Truncate.",
    },
    {
      id: "greek-and-turkish",
      title: "Capitals of an eyebrow",
      text: 'An eyebrow is written as usual and set in capitals by CSS, so screen readers read words and not letters. Turkish needs `lang="tr"` to get its dotted capital I. Greek stays in small letters, because its capitals lose their accents.',
    },
    {
      id: "meaning",
      title: "Tones that mean something",
      text: "A colour alone doesn't tell everybody that something went wrong. Say it in the words too, or use Inline Message, which has an icon and a word for screen readers, or FieldError below a field.",
    },
  ],
  props: [
    {
      component: "Text",
      rows: textProps,
      inherits: {
        ...renderNote("div"),
        text: "Also takes any attribute of a paragraph. More on render in",
      },
    },
  ],
  variants: {
    axes: {
      size: ["lead", "body-lg", "body", "body-sm", "label", "caption", "eyebrow"],
      weight: ["normal", "medium", "semibold", "bold"],
      tone: ["default", "muted", "primary", "success", "warning", "error"],
    },
  },
  accessibility:
    'Plain text for a screen reader: neither the capitals of an eyebrow nor what lines cuts changes what is read. Every tone has 4.5:1 on the page and on a card, in light and dark. With isolate the element has dir="auto".',
} as const satisfies Item;
