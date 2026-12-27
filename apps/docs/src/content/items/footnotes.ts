import type { FootnoteListOwnProps, FootnoteRefOwnProps, FootnotesProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const root: PropDocs<FootnotesProps> = {
  children: {
    type: "ReactNode",
    description: "The text with its references, and the list at its end.",
  },
  notes: {
    type: "readonly { id: string; content: ReactNode }[]",
    description:
      "The notes, where they aren't written in the text. By default they are what the references hold.",
  },
  marks: {
    type: '"numbers" | "letters" | "symbols"',
    default: '"numbers"',
    description: "What a note is called by: 1, 2, 3, or a, b, c, or *, †, ‡.",
  },
  preview: {
    type: '"popover" | "none"',
    default: '"popover"',
    description:
      "What a press on a mark does: it shows the note right there, or goes to the list as a link does.",
  },
  idPrefix: {
    type: "string",
    description:
      "What the ids of the notes in the page begin with, for addresses that people can read and keep. Give each text on a page another one. By default it is an id from React.",
  },
  noteLabel: {
    type: "string",
    default: '"Note"',
    description: "What a screen reader says before the number.",
  },
  listLabel: {
    type: "string",
    default: '"All notes"',
    description: "The link in the popover that leads to the list.",
  },
};

const reference: PropDocs<FootnoteRefOwnProps> = {
  id: {
    type: "string",
    required: true,
    description: "Which note it is. A second one with the same id points to the same note.",
  },
  children: {
    type: "ReactNode",
    description:
      "The note. It is written once, at the first place that needs it, or in notes on Footnotes.",
  },
};

const list: PropDocs<FootnoteListOwnProps> = {
  title: {
    type: "ReactNode",
    default: '"Notes"',
    description: "Its heading. null leaves it out; then name the list with aria-label.",
  },
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    default: "2",
    description: "The heading's level in the page's outline.",
  },
  backLabel: {
    type: "(note: string, place: number | undefined) => string",
    description:
      'The name of a way back, from the note\'s number and, if several places point to the note, which of them it is. By default "Back to reference 1", and "Back to reference 1, place 2".',
  },
};

export default {
  kind: "component",
  id: "footnotes",
  title: "Footnotes",
  description: "Numbered notes in a text, readable in place and listed at the end.",
  category: "typography",
  keywords: ["endnotes", "annotations", "references", "superscript", "asterisk", "small print"],
  imports: ["FootnoteList", "FootnoteRef", "Footnotes"],
  usage:
    '<Footnotes>\n  <p>\n    The lamp burned oil.\n    <FootnoteRef id="oil">Nine litres in a night.</FootnoteRef>\n  </p>\n  <FootnoteList />\n</Footnotes>',
  examples: ["footnotes-article", "footnotes-shared", "footnotes-from-data", "footnotes-symbols"],
  exampleTitles: {
    "footnotes-shared": "One note for two places",
    "footnotes-from-data": "Notes from data, and marks that lead to the list",
    "footnotes-symbols": "Conditions of a price",
  },
  notes: [
    {
      id: "numbers",
      title: "Who counts",
      text: "The place in the text gives the number. Put a note in between, or move a paragraph, and all numbers and the list follow. A note without a place in the text isn't listed.",
    },
    {
      id: "without-a-space",
      title: "Behind the word",
      text: "Write the reference right behind the word or the full stop, without a space. A line then never ends between the two. A line break in your code is no space.",
    },
    {
      id: "what-it-holds",
      title: "What a note may hold",
      text: "Words, links, pictures, even several paragraphs: the note is drawn in the list and in the popover, never in the paragraph itself. As it can be there twice, give nothing in it an `id`.",
    },
    {
      id: "addresses",
      title: "Links to a note",
      text: 'The ids in the page are made by React and can change. If people should be able to keep a link to a note, set `idPrefix`: with `idPrefix="lamp"` the note `oil` has the address `#lamp-oil`.',
    },
    {
      id: "long-pages",
      title: "Several texts on a page",
      text: "Put each into a Footnotes of its own. Each counts from one and has its own list.",
    },
    {
      id: "suspense",
      title: "With Suspense on a server",
      text: "Put `Suspense` around a whole Footnotes, not around a part of its text that has notes. React wakes such a part up after the rest, so the list would have fewer notes than in the server's HTML, and React would draw the page anew.",
    },
  ],
  props: [
    { component: "Footnotes", rows: root },
    {
      component: "FootnoteRef",
      rows: reference,
      inherits: {
        text: "Also takes any attribute but href of an",
        label: "a",
        href: "https://developer.mozilla.org/docs/Web/HTML/Element/a",
      },
    },
    {
      component: "FootnoteList",
      rows: { ...list, render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: { marks: ["numbers", "letters", "symbols"], preview: ["popover", "none"] },
  },
  keyboard: [
    { keys: "Tab", action: "Goes to the next mark in the text." },
    {
      keys: "Enter",
      action: "Shows the note of the mark, or goes to the list when preview is none.",
    },
    { keys: "Escape", action: "Closes the note, and the focus is on its mark again." },
  ],
  accessibility:
    "A mark is a link named Note and its number, and 24 px high for a finger, while the line stays as it is. The open note is a dialog with the same name, so a screen reader reads it when it opens. The list is a region of end notes under its heading, and each way back says which place it leads to. After a jump the place has the focus and lights up for two seconds, or with reduced motion for as long as it has the focus. Without a script every mark leads to the list, which is in the server's HTML. On paper the ways back are left out.",
  size: {
    limit: 3_600,
    why: "It numbers the notes by their places, shows them where they are asked for and lists them with a way back to each place: three parts of one thing.",
  },
  variables: [
    {
      name: "--glowyx-footnotes-width",
      default: "20rem",
      description: "The most width of a note that opens over the text.",
      part: "popover-content",
    },
    {
      name: "--glowyx-footnotes-gap",
      default: "0.25rem",
      description: "The space between two notes of the list.",
      part: "footnote-list-items",
    },
  ],
} as const satisfies Item;
