import type {
  UndoableLabels,
  UndoToastHandle,
  UndoToastOptions,
  UseUndoableOptions,
  UseUndoableReturn,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UndoToastOptions> = {
  title: {
    type: "ReactNode | ((count: number) => ReactNode)",
    description:
      'Required. What has happened, such as "Message archived". A function gets how many calls the group holds.',
  },
  description: { type: "ReactNode", description: "A line of detail under it." },
  onUndo: {
    type: "() => unknown",
    description: "Required. Takes it back. If it throws or its promise rejects, the toast says so.",
  },
  onCommit: {
    type: "(context: { keepalive: boolean }) => unknown",
    description:
      "Makes it final: the time is over, or somebody closed the toast or leaves the page. keepalive is true in that last case: pass it to fetch.",
  },
  timeout: {
    type: "number",
    default: "8000",
    description: "Milliseconds in which it can be taken back. 0 waits until the toast is closed.",
  },
  group: {
    type: "string",
    description:
      "Joins the calls with the same name into one toast while it is open. Each starts the time anew, and Undo takes all of them back, the last one first.",
  },
  layout: {
    type: '"inline" | "stacked"',
    default: '"inline"',
    description: "The button at the end of the title's line, or under the text.",
  },
  showTimer: {
    type: "boolean",
    default: "true",
    description: "Shows the time left as a ring round the icon.",
  },
  icon: { type: "ReactNode", description: "The icon in the ring. Default: an arrow turning back." },
  shortcut: {
    type: "boolean",
    default: "false",
    description:
      "Lets Ctrl+Z, or Command+Z on a Mac, take back the last one. A text field keeps the keys to itself.",
  },
  labels: {
    type: "Partial<UndoToastLabels>",
    description: "Its own words, for another language: see Labels.",
  },
};

const handle: PropDocs<UndoToastHandle> = {
  id: { type: "string", description: "The toast's id. toast.dismiss(id) makes it final." },
  undo: { type: "() => void", description: "Takes it back now, as the button does." },
  commit: { type: "() => void", description: "Makes it final now." },
};

const hookOptions: PropDocs<
  Pick<UseUndoableOptions<unknown>, "apply" | "revert" | "commit" | "labels">
> = {
  apply: {
    type: "(item: Item) => void",
    description: "Required. Shows the change at once, such as by taking the item out of your list.",
  },
  revert: {
    type: "(item: Item) => void",
    description: "Required. Takes it back: when Undo is pressed, and when commit fails.",
  },
  commit: {
    type: "(item: Item, context: { keepalive: boolean }) => unknown",
    description:
      "Required. Makes it final once the time is over. If its promise rejects, the change is taken back and a toast offers another try.",
  },
  labels: {
    type: "Partial<UndoableLabels>",
    description: "Its own words, for another language: see Labels.",
  },
};

const hookReturn: PropDocs<UseUndoableReturn<unknown>> = {
  run: {
    type: "(item: Item, title: ReactNode | ((count: number) => ReactNode)) => UndoToastHandle",
    description:
      "Applies the change to one item and shows the toast with this title. The same function at every render.",
  },
  pending: {
    type: "readonly Item[]",
    description:
      "The items whose change isn't final yet: those that wait, and those on their way to the server.",
  },
};

const labels: PropDocs<UndoableLabels> = {
  undo: { type: "ReactNode", default: '"Undo"', description: "The button." },
  available: {
    type: "string",
    default: '"Undo available"',
    description: "Said to screen readers after the title.",
  },
  undoing: {
    type: "ReactNode",
    default: '"Undoing…"',
    description: "While the promise of onUndo is on its way.",
  },
  restored: {
    type: "ReactNode",
    default: '"Restored"',
    description: "In place of the title once it is taken back.",
  },
  undoFailed: {
    type: "ReactNode",
    default: '"This couldn\'t be undone"',
    description: "When onUndo fails, over the error's message.",
  },
  failed: {
    type: "(count: number) => ReactNode",
    default: '"The change couldn\'t be saved"',
    description: "useUndoable only: when commit fails, over the error's message.",
  },
  retry: {
    type: "ReactNode",
    default: '"Try again"',
    description: "useUndoable only: the button beside that.",
  },
};

export default {
  kind: "component",
  id: "undo-toast",
  title: "Undo Toast",
  description: "Does the thing at once and gives a few seconds to take it back.",
  category: "feedback",
  keywords: ["undo", "snackbar", "optimistic update", "archive", "delete", "restore"],
  // The Toaster shows what toastUndo() makes, and no import leads from here to it.
  needs: ["toast"],
  imports: ["Button", "toastUndo"],
  clientUsage: true,
  usage:
    'export function ArchiveButton({ id, onArchived }: { id: string; onArchived: (is: boolean) => void }) {\n  function archive() {\n    onArchived(true);\n    toastUndo({\n      title: "Message archived",\n      onUndo: () => onArchived(false),\n      onCommit: ({ keepalive }) =>\n        fetch("/api/archive/" + id, { method: "POST", keepalive }),\n    });\n  }\n\n  return <Button onClick={archive}>Archive</Button>;\n}',
  examples: [
    "undo-toast-basic",
    "undo-toast-grouped",
    "undo-toast-failing",
    "undo-toast-without-limit",
  ],
  exampleTitles: {
    "undo-toast-basic": "Archive a message",
    "undo-toast-grouped": "Several, one after another",
    "undo-toast-failing": "When the server refuses",
    "undo-toast-without-limit": "Without a time limit",
  },
  notes: [
    {
      id: "one-of-two",
      title: "One of the two, once",
      text: "Of `onUndo` and `onCommit` exactly one runs, and only once. Pressing Undo runs the first. The time running out, closing the toast and leaving the page run the second. The toast needs the `Toaster` in your root layout, and goes by its clock: that stops while the pointer or the focus is with the toasts, and while people are in another window. A toast that newer ones have pushed off the screen still becomes final at its time.",
    },
    {
      id: "hook",
      title: "The whole pattern",
      text: "`useUndoable` also handles the part that is easy to forget: a request that fails after the time is over. The change is taken back on the screen, and a toast offers to try again. It goes on when the component that called it has gone, so its functions should change a store or a parent's state.",
      code: 'const { run, pending } = useUndoable<Message>({\n  apply: (message) => hide(message.id),\n  revert: (message) => show(message.id),\n  commit: (message, { keepalive }) => api.archive(message.id, { keepalive }),\n  group: "archive",\n});\n\nrun(message, (count) => (count === 1 ? "Message archived" : count + " messages archived"));',
    },
    {
      id: "leaving",
      title: "When people leave the page",
      text: "What is still open is made final at once, with `keepalive: true`. Pass that to `fetch`, or the browser drops the request with the page. A phone may end a tab in the background without a word. Where that must not happen, tell your server at once, and undo with a second request.",
    },
    {
      id: "another-way",
      title: "A second way back",
      text: "Eight seconds aren't enough for everybody. Have another way back as well, such as an archive or a bin. For what can't be brought back at all, ask first, with Confirm.",
    },
  ],
  picture: { press: "Archive", after: 900 },
  props: [
    { component: "toastUndo()", rows: options },
    { component: "What it returns", rows: handle },
    {
      component: "useUndoable()",
      rows: hookOptions,
      inherits: {
        text: "Also takes timeout, group, layout, showTimer, icon and shortcut, as described under",
        label: "toastUndo()",
        href: "#props",
      },
    },
    { component: "What useUndoable() returns", rows: hookReturn },
    { component: "Labels", rows: labels },
  ],
  // A toast shows once something happened: the examples send each kind.
  variants: null,
  keyboard: [
    { keys: "F6", action: "Moves focus to the toasts, whose clocks then stop, and back." },
    { keys: "Tab", action: "Moves on to Undo and the close button." },
    { keys: "Ctrl+Z or Command+Z", action: "With shortcut: takes back the last one." },
  ],
  accessibility:
    'The toast is read politely, with "Undo available" after its title, and once more when it is taken back. The ring is hidden from screen readers. The time stops while the pointer or the focus is there, and timeout: 0 takes the limit away.',
  motion:
    "The ring runs down against the clock and costs no rendering. With reduced motion it isn't drawn.",
} as const satisfies Item;
