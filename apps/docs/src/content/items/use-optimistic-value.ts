import type { UseOptimisticValueOptions, UseOptimisticValueReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseOptimisticValueOptions<unknown>> = {
  value: {
    type: "T",
    description: "What the server last said. When it changes, it is shown.",
  },
  onCommit: {
    type: "(next: T) => void | { value: T } | Promise<void | { value: T }>",
    description:
      "Sends a choice. A rejected promise takes the change back. Resolve with { value } when the server may take another value than it was sent. Without a promise the change counts as saved.",
  },
  delay: {
    type: "number",
    default: "0",
    description: "Waits so many milliseconds for further changes, and sends only the last.",
  },
  isEqual: {
    type: "(a: T, b: T) => boolean",
    default: "Object.is",
    description: "Whether two values are the same. Needed for objects and lists.",
  },
};

const rows: PropDocs<UseOptimisticValueReturn<unknown>> = {
  value: { type: "T", description: "What to show: the last choice, or what the server said." },
  set: {
    type: "(next: T | ((last: T) => T)) => void",
    description: "Shows a value at once, and sends it. Takes a function of the last value, too.",
  },
  flush: { type: "() => void", description: "Sends a change that still waits for its delay." },
  pending: { type: "boolean", description: "true from a change until the server's answer." },
  error: {
    type: "unknown",
    description: "Why the last change wasn't saved, or null. The next change clears it.",
  },
};

export default {
  kind: "hook",
  id: "use-optimistic-value",
  title: "useOptimisticValue",
  description: "Shows a change at once, sends the last one, and goes back when saving fails.",
  category: "hooks",
  keywords: ["optimistic update", "autosave", "debounce", "rollback", "like button", "quantity"],
  imports: ["Button", "useOptimisticValue"],
  usage:
    'export function Follow({ following }: { following: boolean }) {\n  const { value, set } = useOptimisticValue({\n    value: following,\n    onCommit: async (next) => {\n      const answer = await fetch("/api/follow", {\n        method: next ? "PUT" : "DELETE",\n        keepalive: true,\n      });\n      if (!answer.ok) throw new Error("That didn\'t work. Try again.");\n    },\n  });\n\n  return <Button onClick={() => set(!value)}>{value ? "Following" : "Follow"}</Button>;\n}',
  clientUsage: true,
  examples: ["use-optimistic-value-quantity", "use-optimistic-value-failure"],
  exampleTitles: {
    "use-optimistic-value-quantity": "Only the last number is sent",
    "use-optimistic-value-failure": "Back again when saving fails",
  },
  notes: [
    {
      id: "one-at-a-time",
      title: "One request at a time",
      text: "While a request is on its way, further changes are kept, and only the newest goes out once it is answered. So answers can't overtake each other, and an older one never replaces a newer choice. When the newest choice is what the server has by then, nothing is sent.",
    },
    {
      id: "what-the-server-took",
      title: "When the server decides otherwise",
      text: "Resolve with `{ value }` when the server can take something else than it was sent, such as 3 when only three are left. Without it the choice stays until `value` changes: the hook can't tell a server that kept the old number from an answer that hasn't reached the page yet.",
      code: "useOptimisticValue({\n  value: line.quantity,\n  delay: 400,\n  onCommit: async (quantity) => {\n    const saved = await saveQuantity(line.id, quantity);\n    return { value: saved.quantity };\n  },\n});",
    },
    {
      id: "failure",
      title: "When saving fails",
      text: "The value goes back to the last one that was saved, and `error` holds the reason until the next change. `fetch` doesn't reject for an answer such as 500: throw an error yourself when it isn't `ok`.",
    },
    {
      id: "leaving",
      title: "Leaving in the middle",
      text: "A change that still waits is sent when the component goes, and when the page is hidden or left. A browser drops requests of a page that is left, so pass `keepalive: true` to `fetch`.",
    },
    {
      id: "lists",
      title: "In a list",
      text: "Give each row a `key` of its own, such as the item's id. Otherwise a choice made for one item shows on the next that takes its place.",
    },
  ],
  signature:
    "useOptimisticValue<T>(options: UseOptimisticValueOptions<T>): UseOptimisticValueReturn<T>",
  parameters: {
    "options.value": options.value,
    "options.onCommit": options.onCommit,
    "options.delay": options.delay,
    "options.isEqual": options.isEqual,
  },
  returns: {
    type: "UseOptimisticValueReturn<T>",
    description: "The value to show, how to change it, and how saving goes.",
    rows,
  },
  accessibility:
    'Set `aria-busy` by `pending`, and leave the control in use: a button that is disabled while it saves drops the focus. Say an `error` in words, in an element with `role="status"` that is there from the start: the value going back is easy to miss.',
} as const satisfies Item;
