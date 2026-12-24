import type { SidenoteAreaOwnProps, SidenoteOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const area: PropDocs<SidenoteAreaOwnProps> = {
  side: {
    type: '"end" | "start" | "alternate"',
    default: '"end"',
    description:
      "The margin that the notes stand in. With alternate, the paragraphs that have notes take turns between both margins from 58rem on; below that all notes stand at the end.",
  },
  containerClassName: {
    type: "string",
    description:
      "Classes for the box around the text, whose width decides whether there is a margin. For its place in a flex or grid container.",
  },
};

const note: PropDocs<SidenoteOwnProps> = {
  mark: {
    type: '"number" | "none"',
    default: '"number"',
    description: "Whether a number ties the note to its place in the text.",
  },
  narrow: {
    type: '"toggle" | "inline"',
    default: '"toggle"',
    description:
      "What happens where there is no margin: the mark opens the note under its line, or the note always stands there.",
  },
  open: {
    type: "boolean",
    description:
      "Whether the note is open where there is no margin, when you keep that yourself. In the margin it is always there.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it is open there at first.",
  },
  onOpenChange: {
    type: "(open: boolean) => void",
    description: "Runs when the mark opens or closes the note.",
  },
  label: {
    type: "string",
    default: '"Side note"',
    description:
      "What a screen reader calls the note, and the button that opens it. Translate it with your page.",
  },
};

export default {
  kind: "component",
  id: "sidenote",
  title: "Sidenote",
  description: "Notes, pictures and asides in the margin beside the line they belong to.",
  category: "typography",
  keywords: ["margin note", "footnote", "aside", "annotation", "essay", "article", "marginalia"],
  imports: ["Sidenote", "SidenoteArea"],
  usage:
    '<SidenoteArea className="space-y-4">\n  <p>\n    The gate closes at high water\n    <Sidenote>About twice a day.</Sidenote> and opens an hour later.\n  </p>\n</SidenoteArea>',
  examples: ["sidenote-basic", "sidenote-picture", "sidenote-start", "sidenote-narrow"],
  exampleTitles: {
    "sidenote-picture": "A picture beside a paragraph",
    "sidenote-start": "Summaries before the text",
    "sidenote-narrow": "Where there is no margin",
  },
  notes: [
    {
      id: "room",
      title: "When there is a margin",
      text: "The box around the text decides, not the window. From 42rem on a margin of 14rem is kept free, and the text has the rest. In a narrower box there is none, and each note stands under its line. Give the area the width of the whole article: `max-w-prose` on it would leave no room for a margin. The same goes for a parent that is only as wide as what is in it, such as an item of a flex row: give that one a width.",
    },
    {
      id: "in-a-paragraph",
      title: "What a note may hold",
      text: "A note is a `span`, so that it can stand in a paragraph. In there it may hold words, links and an `img`, but no paragraph, list or `figure`: a browser would end the paragraph before them. For those put the note between two paragraphs and make it a `div` with `render={<div />}`. Take the number away too, with `mark` set to `none`, since there is no word for a number to stand at.",
    },
    {
      id: "nested",
      title: "Lists, quotes and tables",
      text: "A note is placed from the edge of the paragraph it is in. In a list or a quote that is indented on the notes' side, it moves in by as much. In a table cell or in one of several columns it would lie over what is beside it, so put it before or after the whole. A paragraph that keeps its floats inside, as `DropCap` does, gets as tall as its note. With `alternate` the direct children of the area take turns, so the paragraphs should be its children. A part with `@container` counts its notes for itself.",
    },
    {
      id: "own-size",
      title: "The size of the margin",
      text: "Two variables on the area, or on the whole page, set the width of the notes and the space between them.",
      code: '<SidenoteArea className="[--glowyx-sidenote-width:12rem] [--glowyx-sidenote-gap:0.5rem]">\n  …\n</SidenoteArea>',
    },
  ],
  props: [
    {
      component: "SidenoteArea",
      rows: {
        ...area,
        className: {
          ...classNameRow,
          description: "Classes for the element that holds the text, not for the box around it.",
        },
      },
      inherits: renderNote("div"),
    },
    { component: "Sidenote", rows: note, inherits: renderNote("span") },
  ],
  variables: [
    {
      name: "--glowyx-sidenote-width",
      default: "14rem",
      description: "The width of a note in the margin.",
    },
    {
      name: "--glowyx-sidenote-gap",
      default: "1rem",
      description: "The least space between two notes in the margin.",
    },
  ],
  variants: {
    axes: {
      side: ["end", "start", "alternate"],
      mark: ["number", "none"],
      narrow: ["toggle", "inline"],
    },
  },
  keyboard: [
    {
      keys: "Tab",
      action:
        "Moves to the next mark, where there is no margin. In the margin there is nothing to press.",
    },
    { keys: "Enter, Space", action: "Opens or closes the note of the mark." },
  ],
  accessibility:
    "A note comes right after its mark in the reading order and has the role note, named by label. Where there is no margin the mark is a button of 24px that says whether its note is open; a closed note isn't read out. With a margin there is no button, and the number is hidden from screen readers, since the note itself follows. The margin needs no script. Without one, and on paper, every note is shown.",
} as const satisfies Item;
