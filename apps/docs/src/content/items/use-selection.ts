import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-selection",
  title: "useSelection",
  description: "Which rows or cards are chosen: one, all, or a stretch with Shift.",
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
  imports: ["Checkbox", "Label", "useSelection"],
  usage: `const people = ["Ada", "Grace", "Alan"];

export function People() {
  const selection = useSelection({ ids: people });

  return (
    <div className="grid gap-2">
      <Label>
        <Checkbox {...selection.allProps} />
        Everybody
      </Label>
      {people.map((name) => (
        <Label key={name}>
          <Checkbox {...selection.itemProps(name)} />
          {name}
        </Label>
      ))}
    </div>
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
      title: "It goes by id, not by place",
      text: 'Sorting changes nothing, and a range follows the order that is on screen now. What a filter hides stays chosen: `all` speaks of the ids in view, and `count` of everything, so tell people about the rest, such as "12 chosen, 3 not shown".',
    },
    {
      id: "deleted",
      title: "Take deleted ids out yourself",
      text: "The hook can't tell a deleted row from a hidden one. Hold `value` yourself and take the ids out of it when you delete them, or call `clear()` after the action, as the third example does.",
    },
    {
      id: "cards",
      title: "Cards without a checkbox",
      text: "Call `toggle(id, { range: event.shiftKey })` in the `onClick` of a button with `aria-pressed`, as the second example does.",
    },
    {
      id: "labels",
      title: "Shift on a label",
      text: "Firefox does nothing for a press with Shift on the text of a label, so there a range needs the box itself. Where the whole row is to be pressed, make it a button that calls `toggle`.",
    },
    {
      id: "data-table",
      title: "Data Table has its own",
      text: "It chooses rows by itself, also with Shift. This hook is for galleries, mail lists and grids of files that you build.",
    },
  ],
  signature:
    "useSelection<Id extends string | number>(options: UseSelectionOptions<Id>): SelectionModel<Id>",
  parameters: {
    ids: {
      type: "readonly Id[]",
      required: true,
      description: "The ids in view, in their order. Ranges and the box for all go by them.",
    },
    value: { type: "readonly Id[]", description: "The chosen ids, when you hold them." },
    defaultValue: { type: "readonly Id[]", default: "[]", description: "What is chosen at first." },
    onValueChange: {
      type: "(value: readonly Id[]) => void",
      description: "Called with all chosen ids when they change.",
    },
    isDisabled: {
      type: "(id: Id) => boolean",
      description: "Which ids stay as they are, whatever is pressed.",
    },
    max: {
      type: "number",
      description: "The most that can be chosen. A range stops when that is reached.",
    },
  },
  returns: {
    type: "SelectionModel<Id>",
    description: "What is chosen, what changes it, and props for each Checkbox.",
    rows: {
      value: {
        type: "readonly Id[]",
        description:
          "The chosen ids, in the order in which they were chosen, also those not in view.",
      },
      count: { type: "number", description: "How many are chosen, also those not in view." },
      all: {
        type: '"none" | "some" | "every"',
        description: "How many of the ids in view are chosen, without the disabled ones.",
      },
      has: { type: "(id: Id) => boolean", description: "Whether an id is chosen." },
      toggle: {
        type: "(id: Id, options?: { range?: boolean }) => void",
        description:
          "Chooses an id, or no longer. With range, all from the last one pressed get the same state.",
      },
      selectAll: {
        type: "() => void",
        description: "Chooses all in view, up to max, or none of them where no more can be chosen.",
      },
      clear: { type: "() => void", description: "Chooses nothing any more, in view or not." },
      itemProps: {
        type: "(id: Id) => object",
        description: "For the Checkbox of an id. A press with Shift chooses a range.",
      },
      allProps: { type: "object", description: "For the Checkbox that stands for all in view." },
    },
  },
  accessibility:
    'Name each checkbox after its row, and the one for all after what it chooses, such as "Choose every file". A range changes boxes that nobody pressed, so say the number of chosen things in an element with `role="status"`. Shift and Space choose a range as well.',
} as const satisfies Item;
