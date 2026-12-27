import type { SortIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<SortIconOwnProps> = {
  direction: {
    type: '"none" | "ascending" | "descending"',
    default: "follows the heading around it",
    description:
      "Which way the column is sorted. Left out, the icon follows the aria-sort of the column heading around it.",
  },
  kind: {
    type: '"arrows" | "chevrons" | "bars" | "letters"',
    default: '"arrows"',
    description: "What it draws.",
  },
  numeric: {
    type: "boolean",
    default: "false",
    description: "For the kind letters: 0 and 9 in place of A and Z.",
  },
  order: {
    type: "number | null",
    description:
      "The column's place when several sort at once, from 1 to 9. It is drawn beside the icon while the column is sorted. null keeps its room free.",
  },
  ...stateIconRows,
};

export default {
  kind: "icon",
  id: "sort-icon",
  title: "Sort Icon",
  description: "Shows in a table's heading which way a column is sorted.",
  category: "icons",
  keywords: ["sorting", "ascending", "descending", "sort arrow", "a to z", "column header"],
  imports: ["Button", "SortIcon"],
  usage:
    'export function NameHeading() {\n  return (\n    <table>\n      <thead>\n        <tr>\n          <th aria-sort="ascending">\n            <Button variant="ghost" size="sm">\n              Name\n              <SortIcon />\n            </Button>\n          </th>\n        </tr>\n      </thead>\n    </table>\n  );\n}',
  examples: ["sort-icon-basic", "sort-icon-table", "sort-icon-several-columns"],
  notes: [
    {
      id: "up",
      title: "Up is the smallest first",
      text: "The arrow points up for `ascending`, as `aria-sort` means it: from A to Z, from 0 to 9, from the oldest to the newest.",
    },
    {
      id: "heading",
      title: "In a heading",
      text: "Set `aria-sort` on the `th`, or `sort` on a `TableHead`, and the icon follows by CSS alone, in a server component too. Only the sorted column has one: leave it out on the others. In a column whose text stands at the end, put the icon before the word, so that the words and the numbers below them end at the same line. The `TableSortButton` of Table has arrows of its own.",
    },
    {
      id: "several",
      title: "Several columns at once",
      text: "Give each sorted column its place as `order`, and `order={null}` to the others: they keep the room of the number free, and no column changes its width on a press. `aria-sort` is meant for one column at a time, so write the whole order in a line that screen readers hear.",
    },
  ],
  props: [{ component: "SortIcon", rows, inherits: svgNote }],
  variants: {
    axes: {
      kind: ["arrows", "chevrons", "bars", "letters"],
      direction: ["none", "ascending", "descending"],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
    },
  },
  accessibility:
    "Hidden from screen readers: `aria-sort` on the heading says which way it is sorted, and the button in the heading has the name. The three states differ in shape, so nobody has to see the change of colour. A column that isn't sorted has quiet arrows, which keep a contrast of 3:1 and more.",
  motion:
    "The arrow that counts slides to the middle and the other fades, the bars grow and shrink, the letters change places. It takes a fifth of a second, in CSS alone, so nothing plays when the page opens. With reduced motion the change is instant.",
} as const satisfies Item;
