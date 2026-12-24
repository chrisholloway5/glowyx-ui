import type { LayoutItemOwnProps } from "glowyx-ui";
import type { Note } from "../item.ts";
import type { PropDocs } from "../types.ts";

/** What the pages of the layout parts say in the same words. */

/** The rows of the props a child of a Stack or a Grid has. Both take them too. */
export const layoutItemRows: PropDocs<LayoutItemOwnProps> = {
  width: {
    type: 'Responsive<"hug" | "fill" | number | string>',
    description:
      '"hug" is as wide as the content, and gets narrower before it runs over. "fill" takes the room there is. Anything else is a fixed width that doesn\'t shrink, but a percentage may.',
  },
  height: {
    type: 'Responsive<"hug" | "fill" | number | string>',
    description:
      'The same for the height. In a column that is only as tall as its content, "fill" has no room to take.',
  },
  minWidth: {
    type: "Responsive<number | string>",
    description: "The least width. It wins over maxWidth.",
  },
  maxWidth: { type: "Responsive<number | string>", description: "The most width." },
  minHeight: {
    type: "Responsive<number | string>",
    description: "The least height. It wins over maxHeight.",
  },
  maxHeight: { type: "Responsive<number | string>", description: "The most height." },
  grow: {
    type: "number",
    default: "1",
    description:
      "Its share of the free room among the children that fill: one with 2 gets twice as much as one with 1.",
  },
  alignSelf: {
    type: 'Responsive<"start" | "center" | "end" | "stretch" | "baseline">',
    description: "Its place across the run of a Stack, in place of the Stack's align.",
  },
  justifySelf: {
    type: 'Responsive<"start" | "center" | "end" | "stretch">',
    description: "Its place along the line in the cell of a grid. In a Stack it does nothing.",
  },
  columnSpan: {
    type: 'Responsive<number | "full">',
    description: 'How many columns of a grid it takes. "full" takes the whole row.',
  },
  rowSpan: { type: "Responsive<number>", description: "How many rows of a grid it takes." },
  columnStart: {
    type: "Responsive<number>",
    description: "The column of a grid it starts in, counted from 1.",
  },
  place: {
    type: '"top-start" | "top" | "top-end" | "start" | "center" | "end" | "bottom-start" | "bottom" | "bottom-end"',
    description:
      "Takes it out of the flow and pins it to this place in its parent. It takes no gap and moves nothing, and a component such as a Button keeps its own size.",
  },
  inset: {
    type: "Responsive<number | string>",
    default: "0",
    description:
      "How far from the edge a placed child sits. Below zero, it sticks out over the edge.",
  },
  respondTo: {
    type: '"screen" | "container"',
    default: '"screen"',
    description:
      "Whether the widths in the other props are widths of the screen or of the nearest container around it.",
  },
};

/** How to write a length, and a value for each width. */
export const valuesNote: Note = {
  id: "values",
  title: "Numbers and widths",
  text: 'A number counts quarter rems, as in Tailwind: `4` is 1rem, or 16px, and so is `"4"`. Any other string is any CSS length, such as `24rem` or `50%`. Where the type says `Responsive`, one value holds everywhere, and an object has one for each width it changes at: `base`, `sm` (40rem), `md` (48rem), `lg` (64rem) and `xl` (80rem). Each holds from its width on. The change happens in CSS, so a server sends the same HTML to a phone and to a desktop.',
  code: '<Stack direction={{ base: "column", md: "row" }} gap={{ base: 4, md: "3vw" }}>\n  …\n</Stack>',
};
