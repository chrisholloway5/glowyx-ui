import type {
  BlockquoteOwnProps,
  BlockquoteSourceOwnProps,
  BlockquoteTextOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const blockquoteProps: PropDocs<BlockquoteOwnProps> = {
  variant: {
    type: '"line" | "marks" | "card" | "epigraph"',
    default: '"line"',
    description:
      "What sets it apart: a line at its start, a large quotation mark, a card, or a narrow column in italics at the end side, for the words before a chapter.",
  },
  size: {
    type: '"md" | "lg"',
    default: '"md"',
    description: "The size of the words. Those of an epigraph are a step smaller.",
  },
  align: {
    type: '"start" | "center"',
    default: '"start"',
    description: "center is for a quotation of up to three lines: longer ones are hard to read.",
  },
};

const textProps: PropDocs<BlockquoteTextOwnProps> = {
  quoteMarks: {
    type: "boolean",
    default: "false",
    description:
      "Sets quotation marks around the words, those of the language that lang names. With several paragraphs each opens with one, and only the last closes.",
  },
};

const sourceProps: PropDocs<BlockquoteSourceOwnProps> = {
  picture: {
    type: "ReactNode",
    description: "Stands before the name instead of the dash, usually an Avatar.",
  },
};

export default {
  kind: "component",
  id: "blockquote",
  title: "Blockquote",
  description: "A quotation with its source, from a short line to several paragraphs.",
  category: "typography",
  keywords: ["quote", "quotation", "citation", "cite", "epigraph", "testimonial", "typography"],
  imports: ["Blockquote", "BlockquoteText", "BlockquoteSource", "InlineQuote"],
  usage:
    "export function Letter() {\n  return (\n    <>\n      <p>\n        He calls it <InlineQuote>the good door</InlineQuote>, and explains:\n      </p>\n      <Blockquote>\n        <BlockquoteText>The door knows, and so do we.</BlockquoteText>\n        <BlockquoteSource>Caretaker of a rowing club</BlockquoteSource>\n      </Blockquote>\n    </>\n  );\n}",
  examples: [
    "blockquote-with-source",
    "blockquote-looks",
    "blockquote-long",
    "blockquote-other-languages",
    "blockquote-epigraph",
    "blockquote-in-a-sentence",
  ],
  exampleTitles: {
    "blockquote-with-source": "With its source",
    "blockquote-long": "Several paragraphs",
    "blockquote-other-languages": "Marks of other languages",
    "blockquote-epigraph": "Before a chapter",
  },
  notes: [
    {
      id: "source",
      title: "The source",
      text: "What stands in a `blockquote` was said by the person quoted, so the name goes beside it: BlockquoteSource is the caption of the figure around both. Put the name of a book or an article in `cite`, and not the name of a person. The attribute `cite` of BlockquoteText takes an address, but no browser shows it: for a link that people can follow, put one in the source as well. Put BlockquoteText itself into the Blockquote and not a component of yours that draws it: beside a source, Blockquote takes any other component for words, and sets them in a `blockquote` of their own.",
      code: '<BlockquoteSource>\n  Harbour office, <Link href="/rules">rules of 2026</Link>\n</BlockquoteSource>',
    },
    {
      id: "without-a-source",
      title: "Without a source",
      text: "Words alone need no parts. Blockquote is then the `blockquote` itself.",
      code: "<Blockquote>The door knows, and so do we.</Blockquote>",
    },
    {
      id: "marks",
      title: "Quotation marks",
      text: "A quotation that is set apart needs no marks, and `quoteMarks` is for those who want them. Don't type them yourself: they come from the language, so set `lang` on a quotation in another one. InlineQuote has the marks of the sentence it stands in, whatever its own `lang`, and the inner ones inside another quotation. CSS draws them all, so they aren't copied with the words.",
    },
    {
      id: "pull-quote",
      title: "A sentence of your own text",
      text: "To show a sentence of the article itself in large letters use Pull Quote: it isn't read out twice.",
    },
  ],
  props: [
    { component: "Blockquote", rows: blockquoteProps },
    { component: "BlockquoteText", rows: textProps },
    { component: "BlockquoteSource", rows: sourceProps, inherits: partsNote },
  ],
  // Blockquote looks for its parts by their type, and a part with a control is another component.
  panel: { controls: { BlockquoteText: { quoteMarks: false } } },
  variants: {
    axes: {
      variant: ["line", "marks", "card", "epigraph"],
      size: ["md", "lg"],
      align: ["start", "center"],
    },
  },
  accessibility:
    "With a source it is a figure that its caption names, around a blockquote. Without one it is the blockquote, and InlineQuote is a q. The large mark, the line and the dash are for the eye only. In forced colours the line and the mark stay, and a card keeps its border.",
  variables: [
    {
      name: "--glowyx-blockquote-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner of a `card`.",
    },
    {
      name: "--glowyx-blockquote-pad",
      default: "1.5rem",
      description: "The space inside a `card`.",
    },
    {
      name: "--glowyx-blockquote-line",
      default: "3px",
      description: "How thick the line beside the words is, or the one above them.",
    },
    {
      name: "--glowyx-blockquote-fill",
      type: "color",
      default: "var(--primary)",
      description: "The line, and the mark of `marks`. Both let some of the page through.",
      part: ["blockquote", "blockquote-mark"],
    },
  ],
} as const satisfies Item;
