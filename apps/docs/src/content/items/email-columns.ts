import type { EmailColumnOwnProps, EmailColumnsOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { emailPartNote } from "../shared/emails.ts";
import type { PropDocs } from "../types.ts";

const columns: PropDocs<EmailColumnsOwnProps> = {
  children: {
    type: "ReactNode",
    description: "Required. Two or three, each an EmailColumn or one part of an email.",
  },
  widths: {
    type: '"halves" | "third-rest" | "rest-third" | "thirds"',
    default: '"halves"',
    description: "How they share the width.",
  },
  gap: { type: "number", default: "16", description: "The space between them, in px." },
  first: {
    type: '"start" | "end"',
    default: '"start"',
    description:
      "start puts the first one on top on a phone, end the last one, such as a picture that stands behind its text on a wide screen.",
  },
  align: {
    type: '"top" | "middle"',
    default: '"top"',
    description: "Where the lower ones stand beside a higher one.",
  },
  width: {
    type: "number",
    default: "542",
    description:
      "How much room they have together, in px. The default fits a frame of 600px, without its line and the space at the sides of a section.",
  },
  dir: {
    type: '"ltr" | "rtl"',
    default: '"ltr"',
    description:
      'Which way the email runs. Needed only with first="end" in one that runs from right to left.',
  },
};

const column: PropDocs<EmailColumnOwnProps> = {
  tone: {
    type: '"default" | "muted"',
    default: '"default"',
    description: "muted stands on the colour of the ground, with corners.",
  },
  align: {
    type: '"start" | "center"',
    default: '"start"',
    description: "Where its text and pictures stand.",
  },
  space: {
    type: "number",
    default: "16 or 0",
    description: "The space below it, in px, also on a phone. 16 if it is muted, else 0.",
  },
  children: {
    type: "ReactNode",
    description: "The parts of an email that stand in it, below each other.",
  },
};

export default {
  kind: "component",
  id: "email-columns",
  title: "Email Columns",
  description: "Two or three columns in an email that stand below each other on a phone.",
  category: "layout",
  keywords: ["email grid", "email layout", "newsletter columns", "two columns", "responsive email"],
  needs: ["email-frame"],
  imports: ["EmailColumn", "EmailColumns", "EmailImage", "EmailText"],
  usage:
    '<EmailColumns widths="third-rest">\n  <EmailImage src="https://alder.example/loaf.jpg" alt="A loaf" width={175} height={175} />\n  <EmailColumn>\n    <EmailText>Rye is back, from Friday on.</EmailText>\n  </EmailColumn>\n</EmailColumns>',
  examples: ["email-columns-basic", "email-columns-three", "email-columns-picture-first"],
  exampleTitles: {
    "email-columns-three": "Three figures",
    "email-columns-picture-first": "The picture first on a phone",
  },
  notes: [
    {
      id: "falls",
      title: "How they fall",
      text: "Each column has a width that it doesn't go beyond. Where the next one finds no room it goes below, as a word does at the end of a line. So it works in programs that leave media queries out. On a phone a column is as wide as the screen, or as it was, whichever is less.",
    },
    {
      id: "width",
      title: "In a frame of another width",
      text: "Give `width` the room that is there: the width of the frame, less 58 for its line and the space at the sides. For `EmailFrame width={480}` that is 422. With too much, the columns stand below each other everywhere.",
    },
  ],
  props: [
    { component: "EmailColumns", rows: columns, inherits: emailPartNote("div") },
    { component: "EmailColumn", rows: column, inherits: emailPartNote("table") },
  ],
  variants: {
    axes: {
      widths: ["halves", "third-rest", "rest-third", "thirds"],
      align: ["top", "middle"],
    },
  },
  accessibility:
    "The columns are read in the order in which they stand on a phone. The tables in them only place things and say so to screen readers.",
} as const satisfies Item;
