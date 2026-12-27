import type { UseItemListOptions, UseItemListReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseItemListOptions<unknown>> = {
  getKey: {
    type: "(value: T) => string",
    description:
      "The id of a value. It becomes the entry's key, and has and toggle compare by it. Without it keys are made up.",
  },
  max: {
    type: "number",
    description: "The most entries that add and toggle fill the list to.",
  },
};

export default {
  kind: "hook",
  id: "use-item-list",
  title: "useItemList",
  description: "A list or a set in state with add, move, change and remove, and keys that stay.",
  category: "hooks",
  keywords: ["list state", "array state", "set state", "line items", "toggle selection", "reorder"],
  imports: ["Button", "useItemList"],
  usage: `export function Guests() {
  const guests = useItemList(["Noor", "Tomas"]);

  return (
    <>
      <ul>
        {guests.items.map(({ key, value }) => (
          <li key={key}>
            {value}
            <Button variant="ghost" onClick={() => guests.remove(key)}>
              Remove {value}
            </Button>
          </li>
        ))}
      </ul>
      <Button onClick={() => guests.add("A guest")}>Add a guest</Button>
    </>
  );
}`,
  clientUsage: true,
  examples: ["use-item-list-basic", "use-item-list-line-items"],
  exampleTitles: {
    "use-item-list-basic": "Choose toppings, three at most",
    "use-item-list-line-items": "Lines of an order that can be moved and removed",
  },
  notes: [
    {
      id: "keys",
      title: "Keys that stay",
      text: "Give `key` to React and to `update`, `move` and `remove`. An entry keeps it while it moves and changes, also a text or a number that appears twice. The keys are the same on the server and in the browser.",
    },
    {
      id: "set",
      title: "As a set",
      text: "`toggle` and `has` compare values as they are, or by `getKey`. With `getKey` no id is added twice. `has` answers for the list that is drawn, and is another function whenever the list changes, so a memoised part that gets it is drawn again.",
    },
    {
      id: "events",
      title: "Several calls in one event",
      text: "They add up, as each sees what the one before it did. The array you pass in is never changed.",
    },
    {
      id: "not",
      title: "What it doesn't do",
      text: "Nothing is sent to a server: for rows that are saved there is `useRecords`. There is no undo either: for that there is `useUndo`.",
    },
  ],
  signature:
    "useItemList<T>(initial: readonly T[] | (() => readonly T[]), options?: UseItemListOptions<T>): UseItemListReturn<T>",
  parameters: {
    initial: {
      type: "readonly T[] | (() => readonly T[])",
      description: "The first values, or a function that makes them. Read once.",
    },
    "options.getKey": options.getKey,
    "options.max": options.max,
  },
  returns: {
    type: "UseItemListReturn<T>",
    description: "The list and what changes it. All functions but has are the same in every draw.",
    rows: {
      items: { type: "readonly { key: string; value: T }[]", description: "The entries in order." },
      values: { type: "readonly T[]", description: "Their values alone." },
      add: {
        type: "(value: T, at?: number) => string | null",
        description:
          "Adds at the end, or at a place, and gives the key. null if it is full or has the id.",
      },
      update: {
        type: "(key: string, next: Partial<T> | ((old: T) => T)) => void",
        description: "Changes one entry: a part of an object, or a function of the old value.",
      },
      remove: { type: "(key: string) => void", description: "Takes one entry out." },
      move: {
        type: "(key: string, to: number) => void",
        description: "Moves an entry to a place counted from 0, at most to an end.",
      },
      toggle: { type: "(value: T) => void", description: "Removes the value, or adds it." },
      has: {
        type: "(value: T) => boolean",
        description: "Whether the value is in the list as it is drawn.",
      },
      clear: { type: "() => void", description: "Empties the list." },
      reset: {
        type: "(values?: readonly T[]) => void",
        description: "Back to the first entries with their keys, or to these values.",
      },
      full: { type: "boolean", description: "Whether max is reached." },
    } satisfies Record<keyof UseItemListReturn<unknown>, unknown>,
  },
  accessibility:
    "Removing a row takes the focus with it. Put it on the next row, or on the button that adds, as the order does. Say what was moved with `useAnnounce`.",
} as const satisfies Item;
