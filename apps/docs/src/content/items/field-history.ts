import type { FieldHistoryOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<FieldHistoryOwnProps> = {
  label: { type: "string", description: "Required. The name of the field, such as Price." },
  entries: {
    type: "FieldHistoryEntry[]",
    description:
      "Every value it has had: `{ id, value, by?, at, reason?, restorable? }`, in any order. Use this or `load`.",
  },
  load: {
    type: "({ cursor, signal }) => Promise<{ entries, cursor? }>",
    description:
      "Gets them when the history is opened first, and the next page with the cursor. What came is kept until `resetKey` changes or a value is brought back.",
  },
  onRestore: {
    type: "(id: string) => unknown",
    description:
      "Brings a value back. A promise keeps the button busy and stands a second press; a refusal is said under the entry. Without it there is no button.",
  },
  resetKey: {
    type: "string | number",
    description:
      "Which record this is. Change it when the field shows another one: what was loaded or waited for is forgotten.",
  },
  children: {
    type: "ReactElement",
    description: "The button that opens it. Without one, a button with a clock.",
  },
  open: { type: "boolean", description: "Whether it is open." },
  defaultOpen: { type: "boolean", default: "false", description: "Whether it starts open." },
  onOpenChange: { type: "(open: boolean) => void", description: "Called when it opens or closes." },
  side: {
    type: '"top" | "bottom" | "left" | "right" | "inline-start" | "inline-end"',
    default: '"bottom"',
    description: "Where it opens on a wide screen. On a phone it is a sheet.",
  },
  size: { type: '"xs" | "sm" | "md"', default: '"sm"', description: "The button with the clock." },
  locale: {
    type: "Intl.LocalesArgument",
    description: "For dates and numbers. Without it the reader's own.",
  },
  timeZone: { type: "string", description: "The zone the dates are written in." },
  now: {
    type: "string | number | Date",
    description: "What the age of a value is counted from. Without it, the clock.",
  },
  labels: { type: "Partial<FieldHistoryLabels>", description: "The words." },
};

export default {
  kind: "component",
  id: "field-history",
  title: "Field History",
  description: "Every value one field has had, with who changed it, when and why.",
  category: "data-display",
  keywords: ["value history", "change log", "audit of a field", "previous values", "revert value"],
  imports: ["FieldHistory"],
  usage:
    '<FieldHistory\n  label="Price"\n  entries={[{ id: "1", value: 1200, by: "Ana", at: "2026-05-03T09:00:00Z" }]}\n/>',
  examples: ["field-history-basic", "field-history-bring-back"],
  exampleTitles: { "field-history-bring-back": "Loaded when opened, and brought back" },
  notes: [
    {
      id: "one-field",
      title: "One field only",
      text: "For everything that happened to a record, use Activity Feed.",
    },
    {
      id: "today",
      title: "The value of today",
      text: "The newest entry is taken for the value of today. It, and every entry with the same text or number, has no Bring back. Set `restorable: false` where a value may not come back for another reason.",
    },
    {
      id: "private",
      title: "Only what may be seen",
      text: "Old values are as private as new ones. Hand over only what this reader may see, and check the right to restore on your server.",
    },
  ],
  props: [{ component: "FieldHistory", rows: ownProps, inherits: renderNote("span") }],
  variants: { axes: { size: ["xs", "sm", "md"] } },
  keyboard: [
    { keys: "Enter or Space", action: "Opens the history, or brings a value back." },
    { keys: "Escape", action: "Closes it. The focus goes back to the button." },
  ],
  accessibility:
    "The button is called History of and the name of the field. The popover, a sheet on a phone, has that heading and an ordered list. Each Bring back says the value and the date. Once it is done the popover closes, the focus stands on the button and it is said. A refusal is said once and written under its entry. Where the focused entry goes, the focus moves to the heading.",
} as const satisfies Item;
