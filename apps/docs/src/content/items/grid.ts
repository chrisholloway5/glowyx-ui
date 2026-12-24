import type { GridOwnProps, LayoutItemOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { layoutItemRows, valuesNote } from "../shared/layout.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const gridProps: PropDocs<Omit<GridOwnProps, keyof LayoutItemOwnProps>> = {
  columns: {
    type: "Responsive<number | string>",
    default: "1",
    description:
      'So many equal columns, or a list of widths such as "16rem 1fr". No column gets wider because of a long word or a table in it.',
  },
  minItemWidth: {
    type: "Responsive<number | string>",
    description:
      "Makes as many equal columns as fit, each at least this wide, and one of the full width where not even one fits. Takes the place of columns.",
  },
  maxColumns: {
    type: "number",
    description: "At most so many columns with minItemWidth, however wide the page is.",
  },
  fit: {
    type: '"fill" | "fit"',
    default: '"fill"',
    description:
      "What minItemWidth does with a row that isn't full. fill keeps the room for more, so that one card alone has its usual width. fit gives the room to those that are there.",
  },
  rows: {
    type: "Responsive<number | string>",
    description:
      'So many rows of the same height, or a list of heights such as "auto 1fr auto". Mostly not needed: rows come by themselves.',
  },
  rowHeight: {
    type: 'Responsive<"auto" | "equal" | number | string>',
    default: '"auto"',
    description:
      "The height of the rows that come by themselves. auto is as high as what is in each, equal makes all as high as the highest, and a length is the least height.",
  },
  gap: {
    type: "Responsive<number | string>",
    default: "6",
    description: "The room between rows and columns.",
  },
  columnGap: {
    type: "Responsive<number | string>",
    description: "The room between columns, where it differs from gap.",
  },
  rowGap: {
    type: "Responsive<number | string>",
    description: "The room between rows, where it differs from gap.",
  },
  align: {
    type: 'Responsive<"start" | "center" | "end" | "stretch" | "baseline">',
    default: '"stretch"',
    description: "Where the children stand up and down in their cells.",
  },
  justify: {
    type: 'Responsive<"start" | "center" | "end" | "stretch">',
    default: '"stretch"',
    description: "Where the children stand along the line in their cells.",
  },
  dense: {
    type: "boolean",
    default: "false",
    description:
      "Fills holes with children from further on. What people see is then no longer in the order in which it is read out and reached with Tab.",
  },
  padding: {
    type: "Responsive<number | string>",
    description: "The room inside the edges.",
  },
  paddingX: {
    type: "Responsive<number | string>",
    description: "The room inside the start and end edges, in place of padding.",
  },
  paddingY: {
    type: "Responsive<number | string>",
    description: "The room inside the top and bottom edges, in place of padding.",
  },
};

export default {
  kind: "component",
  id: "grid",
  title: "Grid",
  description: "Puts things in equal columns, or in as many as fit, with one gap for all.",
  category: "layout",
  keywords: [
    "columns",
    "css grid",
    "cards",
    "auto-fill",
    "responsive layout",
    "simple grid",
    "row",
  ],
  imports: ["Grid"],
  usage:
    "export function Plans() {\n  return (\n    <Grid columns={{ base: 1, md: 3 }} gap={4}>\n      <div>Solo</div>\n      <div>Team</div>\n      <div>School</div>\n    </Grid>\n  );\n}",
  examples: ["grid-basic", "grid-as-many-as-fit", "grid-uneven", "grid-spans", "grid-equal-rows"],
  exampleTitles: {
    "grid-as-many-as-fit": "As many as fit",
    "grid-uneven": "A fixed column beside one that fills",
    "grid-spans": "A wide first card",
    "grid-equal-rows": "Rows of one height",
  },
  notes: [
    {
      id: "columns-or-item-width",
      title: "By the screen or by the room",
      text: "`columns` with an object changes at widths of the screen. `minItemWidth` needs no widths at all: it goes by the room the grid itself has, so it is also right in a panel, or beside a sidebar that opens and closes. Take it for cards that are all alike, and `columns` when you want to say how many there are.",
      code: '<Grid minItemWidth="16rem" maxColumns={4}>\n  …\n</Grid>',
    },
    {
      id: "spans",
      title: "Over several columns",
      text: 'Children need nothing. One that takes more than a column is a `LayoutItem` with `columnSpan`. When the grid has fewer columns than that on a small screen, the span is cut to what is there, where plain CSS would add columns and push the page sideways. That works when `columns` are numbers. With `minItemWidth`, or a list of widths, only `columnSpan="full"` is safe at every width. A Grid that spans columns, directly in another that does the same, needs a `LayoutItem` around it to carry the span.',
      code: '<Grid columns={{ base: 1, sm: 2, lg: 4 }}>\n  <LayoutItem columnSpan={2}>…</LayoutItem>\n  <LayoutItem columnSpan="full">…</LayoutItem>\n</Grid>',
    },
    valuesNote,
    {
      id: "wide-content",
      title: "Tables and code in a column",
      text: "A column keeps its width whatever is in it, and long words break. What can't break, such as a wide table, then runs over its cell. Give it a box that scrolls: a `Table` has one.",
    },
    {
      id: "inside-a-row",
      title: "In a row of a Stack",
      text: 'A Grid is as wide as the element around it. In a row, where children are only as wide as their content, give it `width="fill"`: it takes the props of a `LayoutItem` itself.',
    },
  ],
  props: [
    {
      component: "Grid",
      rows: { ...gridProps, ...layoutItemRows, render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: {
      columns: [1, 2, 3, 4, 6, 12],
      rowHeight: ["auto", "equal"],
      align: ["start", "center", "end", "stretch"],
    },
    except: [
      {
        when: { columns: [1], rowHeight: ["auto"], align: ["start", "center", "end"] },
        why: "Each child has a row of its own height, so there is no room to stand elsewhere in it.",
      },
      {
        when: { columns: [12], rowHeight: ["equal"] },
        why: "All twelve stand in one row, so there is no second one to be equal to.",
      },
    ],
  },
  accessibility:
    'A plain `div` for layout. It never has `role="grid"`: that is a table with arrow keys. Pass `render={<ul />}` with `li` children, and a screen reader says how many there are. People see the children in the order in which they are read out, row by row. `dense` breaks that: use it only where the order doesn\'t matter, such as a wall of pictures without links.',
} as const satisfies Item;
