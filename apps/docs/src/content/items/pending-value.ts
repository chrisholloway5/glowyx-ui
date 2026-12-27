import type { PendingValueOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<PendingValueOwnProps> = {
  value: { type: "ReactNode", description: "The value that counts now." },
  pending: {
    type: "ReactNode",
    description:
      "The value that waits. Without one, null or equal to value, only the value is drawn.",
  },
  by: { type: "string", description: "Who changed it." },
  since: { type: "string | number | Date", description: "Since when it waits." },
  reason: { type: "ReactNode", description: "Why." },
  from: { type: "string", description: 'The day from which it holds, such as "2026-06-01".' },
  onWithdraw: {
    type: "() => unknown",
    description: "Shows Withdraw. A promise keeps it busy; if it rejects, its message shows.",
  },
  layout: {
    type: '"inline" | "stack"',
    default: '"inline"',
    description: "In a line, or one above the other.",
  },
  tone: {
    type: '"default" | "info" | "success" | "warning" | "error" | "brand"',
    default: '"warning"',
    description: "The colour of the dashed line under the waiting value.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The size of the text." },
  locale: { type: "Intl.LocalesArgument", description: "The language of the dates." },
  timeZone: { type: "string", description: "Whose day it is." },
  now: {
    type: "string | number | Date",
    description: "The time on the server, so that its page says how long ago already.",
  },
  labels: {
    type: "Partial<PendingValueLabels>",
    description:
      "The words, for another language: willBe, waiting, details, title, by, since, reason, from, withdraw and failed.",
  },
};

export default {
  kind: "component",
  id: "pending-value",
  title: "Pending Value",
  description: "The value in force beside the one that waits for a yes, and who changed it.",
  category: "data-display",
  keywords: [
    "pending change",
    "awaiting approval",
    "proposed value",
    "old and new value",
    "scheduled change",
    "draft value",
  ],
  imports: ["PendingValue"],
  usage:
    'export function Fee() {\n  return <PendingValue value="1,200" pending="1,350" by="Ben" />;\n}',
  examples: ["pending-value-basic", "pending-value-in-a-table", "pending-value-cancel"],
  exampleTitles: {
    "pending-value-in-a-table": "In a column of numbers",
    "pending-value-cancel": "Withdraw it",
  },
  notes: [
    {
      id: "server",
      title: "What it says is yours",
      text: "Which value counts and which waits comes from your server, and so does whether it can still be withdrawn. When the yes has come, give the new value and drop pending. The button for the details is there once you give by, since, reason, from or onWithdraw.",
    },
  ],
  props: [{ component: "PendingValue", rows: ownProps, inherits: renderNote("span") }],
  variants: { axes: { layout: ["inline", "stack"], size: ["md", "sm"] } },
  keyboard: [
    { keys: "Tab", action: "Goes to the button for the details, if there are any." },
    { keys: "Enter, Space", action: "Opens them." },
    { keys: "Escape", action: "Closes them and goes back to the button." },
  ],
  accessibility:
    'It reads as one sentence: the value, "will be", the waiting one, "waiting for approval". The arrow is hidden, and the waiting value has a dashed line as well as a colour. When the button goes with what waited, the value takes its focus.',
} as const satisfies Item;
