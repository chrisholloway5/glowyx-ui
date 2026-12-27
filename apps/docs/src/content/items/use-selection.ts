import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-selection",
  title: "useSelection",
  description: "Which rows or cards are chosen: one, all, or a stretch with Shift, kept by id.",
  category: "hooks",
  keywords: [
    "row selection",
    "checkbox selection",
    "shift click",
    "select all",
    "multi select",
    "gallery selection",
    "file grid",
    "mail list",
  ],
  imports: ["Button", "Checkbox", "useSelection"],
  usage: `export function Choose() {
  const selection = useSelection({ ids: ["ada", "grace"] });

  return (
    <Checkbox aria-label="Choose Ada" {...selection.itemProps("ada")} />
  );
}`,
  clientUsage: true,
  examples: ["use-selection-basic", "use-selection-range", "use-selection-bar"],
  exampleTitles: {
    "use-selection-basic": "A list with a box for all",
    "use-selection-range": "A gallery with Shift",
    "use-selection-bar": "Actions for what is chosen",
  },
  notes: [
    {
      id: "by-id",
      title: "Selection goes by id, not by place",
      text: "Sorting or filtering changes the order on screen, and a stretch with Shift follows the order now on screen. An id that a filter hides stays chosen, because a filter hides rows and doesn't unchoose them. `count` tells the whole, so the page can show the line \"12 chosen, 3 not shown\".",
    },
    {
      id: "prune",
      title: "Dropping what was deleted",
      text: "Ids that leave the list stay chosen on purpose. When rows are really deleted, prune them yourself: `useSelection({ ids, value: selection.value.filter((id) => alive.has(id)) })`, or call `clear` and choose again.",
    },
    {
      id: "data-table",
      title: "Data Table brings its own",
      text: "This hook is for galleries, mail lists and file grids of your making. The Data Table already handles selection inside itself, and needs no help here.",
    },
    {
      id: "max",
      title: "A limit in the middle of a stretch",
      text: "With `max`, a range stops when it is full and the rest is refused, and `selectAll` adds only up to the limit. Disabled ids are skipped by ranges and by all, and are never chosen.",
    },
  ],
  signature:
    "useSelection<Id extends string | number>(options: UseSelectionOptions<Id>): SelectionModel<Id>",
  parameters: {
    ids: {
      type: "readonly Id[]",
      required: true,
      description:
        "The ids in view, in their order. Ranges and the header go by this order. The array may be written in the render and may change.",
    },
    value: {
      type: "Id[]",
      description:
        "The chosen ids, when the owner holds them. `undefined` leaves the selection to the hook.",
    },
    defaultValue: {
      type: "Id[]",
      default: "[]",
      description: "What the selection begins with when the hook holds it. Later changes do nothing.",
    },
    onValueChange: {
      type: "(value: Id[]) => void",
      description: "Called after the selection changes, with the new list of chosen ids.",
    },
    isDisabled: {
      type: "(id: Id) => boolean",
      description:
        "Says which ids can't be chosen. Disabled ids are skipped by ranges and by all, and their checkbox is disabled.",
    },
    max: {
      type: "number",
      description:
        "The most that may be chosen at once. A range stops when it is full, and the rest is refused.",
    },
  },
  returns: {
    type: "SelectionModel<Id>",
    description: "The chosen ids and the ways to change them. Every function keeps its identity.",
    rows: {
      value: {
        type: "Id[]",
        description: "The chosen ids, in the order they were chosen. Ids that left `ids` stay here.",
      },
      count: {
        type: "number",
        description: "How many are chosen, the ones out of view too.",
      },
      all: {
        type: '"none" | "some" | "every"',
        description: "What the header box says about the ids in view. An empty list gives none.",
      },
      has: {
        type: "(id: Id) => boolean",
        description: "Whether one id is chosen, quickly, however long the list is.",
      },
      toggle: {
        type: "(id: Id, options?: { range?: boolean }) => void",
        description:
          "Chooses or unchooses one id. With `range`, it gives every id from the last one pressed to this one the state this one gets, in the order now on screen.",
      },
      selectAll: {
        type: "() => void",
        description: "Adds every id in view that can be chosen; pressing it again takes those away.",
      },
      clear: {
        type: "() => void",
        description: "Unchooses everything, the ids out of view too.",
      },
      itemProps: {
        type: "(id: Id) => SelectionItemProps",
        description:
          "The props for the `Checkbox` of one row or card: checked, disabled and onCheckedChange, with Shift read from the event.",
      },
      allProps: {
        type: "SelectionAllProps",
        description:
          "The props for the `Checkbox` in the header: checked, indeterminate and onCheckedChange, which chooses or unchooses what is in view.",
      },
    },
  },
  accessibility:
    "Give each checkbox the name of its row, and let the header box say what it chooses, such as \"Choose every file\". Say the number of chosen things politely after a range, in a live region such as `role=\"status\"`. A range works with Shift and Space, which reach the checkbox event.",
} as const satisfies Item;
