import type { UseOverflowItemsOptions, UseOverflowItemsReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseOverflowItemsOptions> = {
  count: { type: "number", description: "How many items there are." },
  reserve: {
    type: "number",
    default: "the button's own width",
    description: 'The width kept for the "more" button, in px.',
  },
  priority: {
    type: "(index: number) => number",
    default: "all the same",
    description: "An item's rank: the lowest goes first, and one with Infinity never goes.",
  },
  direction: {
    type: '"end" | "middle" | "start"',
    default: '"end"',
    description:
      "Which of the items with the same rank go first. With middle the first and the last item stay longest, as in a trail of pages.",
  },
};

const rows: PropDocs<UseOverflowItemsReturn> = {
  ref: { type: "RefCallback<HTMLElement>", description: "For the row." },
  itemRef: {
    type: "(index: number) => RefCallback<HTMLElement>",
    description: "For each item, by its place.",
  },
  moreRef: {
    type: "RefCallback<HTMLElement>",
    description: "For the button that opens the rest. Draw it only while something is hidden.",
  },
  hidden: {
    type: "ReadonlySet<number>",
    description:
      "The places of the items that don't fit, in order. Empty on the server and before the first measure.",
  },
};

export default {
  kind: "hook",
  id: "use-overflow-items",
  title: "useOverflowItems",
  description: "Finds out how many items of a row fit, so that the rest can go into a menu.",
  category: "hooks",
  keywords: ["overflow menu", "priority navigation", "more button", "responsive toolbar", "fit"],
  imports: ["Badge", "useOverflowItems"],
  usage:
    'const tags = ["Ceramics", "Glazing", "Wood firing", "Kilns"];\n\nexport function Tags() {\n  const { ref, itemRef, moreRef, hidden } = useOverflowItems({ count: tags.length });\n\n  return (\n    <div ref={ref} className="flex gap-2 overflow-clip">\n      {tags.map((tag, index) => (\n        <Badge key={tag} ref={itemRef(index)}>\n          {tag}\n        </Badge>\n      ))}\n      {hidden.size > 0 && <Badge ref={moreRef}>{hidden.size} more</Badge>}\n    </div>\n  );\n}',
  clientUsage: true,
  examples: ["use-overflow-items-basic", "use-overflow-items-priority", "use-overflow-items-names"],
  exampleTitles: {
    "use-overflow-items-priority": "The main action stays",
    "use-overflow-items-names": "A count in place of a menu",
  },
  notes: [
    {
      id: "the-row",
      title: "What the row needs",
      text: "Its items beside each other, with `flex` for example: in a plain list each of them is as wide as the list, so all go behind the button. A width of its own, from its parent and not from its items: `w-full`, or `min-w-0 flex-1` in another row. Space its items with `gap`, as margins aren't counted, and keep them from shrinking with `shrink-0` (Button and Badge do that already). `overflow-clip` cuts off what doesn't fit until the first measure; with it, pad the row by 4px or more so that focus rings aren't cut.",
    },
    {
      id: "hidden-items",
      title: "Where the hidden items are",
      text: "They stay in the document, out of sight and out of reach of the keyboard and of screen readers, so that they can be measured again when the row, its words or its font change. The hook hides them itself: go on drawing them all.",
    },
  ],
  signature: "useOverflowItems(options: UseOverflowItemsOptions): UseOverflowItemsReturn",
  parameters: {
    "options.count": options.count,
    "options.reserve": options.reserve,
    "options.priority": options.priority,
    "options.direction": options.direction,
  },
  returns: {
    type: "UseOverflowItemsReturn",
    description: "The refs, and which items don't fit.",
    rows,
  },
  accessibility:
    'When an item that has the focus gets hidden, the focus goes to the "more" button. When everything fits again and that button goes, it goes to the first item that came back. Give an icon button a name, such as "More actions".',
  size: {
    limit: 1900,
    why: "It measures, hides and brings back the items itself, and carries the focus along, so that no component that uses it has to.",
  },
} as const satisfies Item;
