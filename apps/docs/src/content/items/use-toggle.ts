import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-toggle",
  title: "useToggle",
  description: "On and off, or the next of a few values, with functions safe to hand to onClick.",
  category: "hooks",
  keywords: [
    "boolean state",
    "useBoolean",
    "useCycle",
    "cycle values",
    "switch state",
    "on off",
    "next value",
  ],
  imports: ["Button", "useToggle"],
  usage: `export function Sort() {
  const [order, next] = useToggle(["newest", "oldest", "cheapest"]);

  return <Button onClick={next}>Sorted by {order}</Button>;
}`,
  clientUsage: true,
  examples: ["use-toggle-basic", "use-toggle-cycle"],
  exampleTitles: {
    "use-toggle-basic": "Show the details",
    "use-toggle-cycle": "List, board, calendar",
  },
  notes: [
    {
      id: "safe-to-hand-on",
      title: "Safe to hand to onClick",
      text: "`toggle` ignores what it is given. A toggle that also takes a value gets the click event from `onClick={toggle}`, keeps it as the value, and is on for ever. Here the third function sets a value, and works like the one from `useState`.",
      code: "const [on, toggle, setOn] = useToggle(false);\n\n<Button onClick={toggle}>Turn</Button>\n<Switch checked={on} onCheckedChange={setOn} />",
    },
    {
      id: "twice",
      title: "Twice in one event",
      text: "Each call starts from the newest value, so two calls in one handler turn twice. Both functions stay the same in every render and can stand in a dependency list.",
    },
    {
      id: "changing-list",
      title: "A list that changes",
      text: "The list may be written in the render and may change. If the present value is no longer in it, the value stays until the next turn, which goes to the first.",
    },
    {
      id: "popups",
      title: "What opens needs no state",
      text: "`Dialog`, `Popover` and `Collapsible` keep their own state and their own attributes. Take this hook only when something else on the page has to know.",
    },
  ],
  signature:
    "useToggle(initial?: boolean): [value: boolean, toggle: () => void, setValue: Dispatch<SetStateAction<boolean>>]\nuseToggle<const T>(values: readonly T[], initial?: NoInfer<T>): [value: T, next: () => void, setValue: Dispatch<SetStateAction<T>>]",
  parameters: {
    values: {
      type: "readonly T[]",
      description:
        "The values in their order, each of them once. After the last comes the first. An empty list without an initial value throws.",
    },
    initial: {
      type: "boolean | T",
      default: "false, or the first of the list",
      description: "The value to begin with. Later changes of it do nothing, as in useState.",
    },
  },
  returns: {
    type: "[value, toggle, setValue]",
    description: "Three things, to be named as you like.",
    rows: {
      value: { type: "T", description: "The present value." },
      toggle: {
        type: "() => void",
        description: "Turns it around, or goes to the next of the list.",
      },
      setValue: {
        type: "Dispatch<SetStateAction<T>>",
        description: "Sets a value, or works it out from the last with a function.",
      },
    },
  },
  accessibility:
    "The hook can't know what your button does, so say it there: `aria-pressed` when it turns something on, `aria-expanded` when it shows something. A button that walks through more than two values needs the present one in its name.",
} as const satisfies Item;
