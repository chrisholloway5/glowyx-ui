import type { OverflowListLabels, OverflowListOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const listProps: PropDocs<OverflowListOwnProps<unknown>> = {
  items: { type: "readonly Item[]", description: "Required. What the row shows, in order." },
  children: {
    type: "(item: Item, state: { hidden: boolean }) => ReactNode",
    description:
      "Required. Draws one item. One without room stays in the page, out of sight, and keeps its state.",
  },
  more: {
    type: "(hiddenItems: Item[]) => ReactNode",
    description:
      "Draws what stands for the items without room: a menu, a popover, or only a number. By default a Badge with +3.",
  },
  labels: {
    type: "Partial<OverflowListLabels>",
    description: "The words that the list writes itself, for another language. See below.",
  },
  getKey: {
    type: "(item: Item, index: number) => Key",
    description:
      "What tells an item from the others. By default a text or a number is its own key, and anything else has its place in the list as key.",
  },
  getPriority: {
    type: "(item: Item) => number",
    description:
      "An item's rank: the lowest gives way first, and one with Infinity never does. By default all have the same.",
  },
  from: {
    type: '"end" | "middle" | "start"',
    default: '"end"',
    description:
      "Where items of the same rank give way. With middle, the first and the last stay longest. The more button stands in that place.",
  },
  min: {
    type: "number",
    default: "1",
    description:
      "How many items are always shown. When even they have no room, they get narrower, and text in them ends in an ellipsis.",
  },
  maxRows: {
    type: "number",
    default: "1",
    description: "How many lines are filled before anything is hidden.",
  },
  gap: {
    type: "Responsive<number | string>",
    default: "2",
    description:
      "The room between the items and between the lines. A number counts quarter rems, as in Stack.",
  },
};

const labels: PropDocs<OverflowListLabels> = {
  more: {
    type: "(count: number) => string",
    default: '"3 more"',
    description: "What a screen reader reads for the number in the default Badge.",
  },
};

export default {
  kind: "component",
  id: "overflow-list",
  title: "Overflow List",
  description: 'A row that shows what fits and gathers the rest under a "more" button.',
  category: "layout",
  keywords: [
    "more button",
    "+3",
    "tags",
    "chips",
    "priority plus",
    "responsive toolbar",
    "truncate",
  ],
  imports: ["Badge", "OverflowList"],
  usage:
    'export function Tags({ tags }: { tags: string[] }) {\n  return (\n    <OverflowList items={tags}>{(tag) => <Badge variant="secondary">{tag}</Badge>}</OverflowList>\n  );\n}',
  clientUsage: true,
  examples: [
    "overflow-list-basic",
    "overflow-list-actions",
    "overflow-list-two-rows",
    "overflow-list-middle",
  ],
  exampleTitles: {
    "overflow-list-basic": "The rest in a popover",
    "overflow-list-actions": "The rest in a menu",
    "overflow-list-two-rows": "Over two lines",
    "overflow-list-middle": "Out of the middle",
  },
  notes: [
    {
      id: "its-width",
      title: "Whose width counts",
      text: "The list goes by its own width, so it also answers when something beside it grows. That width has to come from what is around it. In a row, give the list `min-w-0 flex-1`; else it is as wide as its items and nothing is ever hidden.",
      code: '<div className="flex items-center gap-4">\n  <h2>Orders</h2>\n  <OverflowList items={filters} className="min-w-0 flex-1">\n    …\n  </OverflowList>\n</div>',
    },
    {
      id: "hidden-items",
      title: "Items without room",
      text: "They stay in the page and are only hidden, so a counter or a half typed filter in one is still there when it comes back. What `more` draws are copies: keep what both of them show, such as whether a filter is on, outside the list.",
    },
    {
      id: "how-many",
      title: "How many",
      text: "Up to about 200 items it answers without delay. For more, a list with a search helps people better.",
    },
  ],
  props: [
    {
      component: "OverflowList",
      rows: { ...listProps, render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
    { component: "OverflowListLabels", rows: labels },
  ],
  variants: {
    axes: { from: ["end", "middle", "start"], maxRows: [1, 2, 3] },
  },
  accessibility:
    'A plain `div`. Pass `render={<ul />}` or `<ol />` where it is a list, and its items become `li`; for a row of buttons, `role="group"` and an `aria-label`. Hidden items are neither read nor reached with Tab. When the item with the focus is hidden, the focus goes to the more button, and back when everything fits again. Name that button with its number, "3 more topics", and make it at least 24px high. Nothing is announced when the width changes. Without a script, and on paper, all items are shown on as many lines as they need.',
} as const satisfies Item;
