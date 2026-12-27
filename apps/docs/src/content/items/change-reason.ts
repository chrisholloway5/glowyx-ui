import type { AskReasonOptions, ChangeReasonDialogOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<ChangeReasonDialogOwnProps> = {
  changes: {
    type: "{ label: string; before?: ReactNode; after?: ReactNode }[]",
    description: "What changes. An empty value is written as a word.",
  },
  reasons: {
    type: "{ id: string; label: string; needsText?: boolean }[]",
    description:
      "Ready reasons. One with needsText wants words too. Without them words are required.",
  },
  minLength: {
    type: "number",
    default: "0",
    description: "The fewest characters of words that are required.",
  },
  lastReason: {
    type: "{ reason?: string; text: string }",
    description: "The reason given last time, which a button brings back.",
  },
  title: {
    type: "ReactNode",
    default: '"Why are you changing this?"',
    description: "The question, which names the dialog.",
  },
  description: { type: "ReactNode", description: "More about it, read after the title." },
  onConfirm: {
    type: "(reason: { reason?: string; text: string }) => unknown",
    description:
      "Saves it. A promise keeps the button busy; if it rejects, its message shows and the words stay.",
  },
  children: { type: "ReactElement", description: "What opens it, such as a Button." },
  labels: {
    type: "Partial<ChangeReasonLabels>",
    description:
      "The words, for another language: title, empty, before, after, reasons, text, reasonMissing, textMissing, tooShort, last, save, cancel and failed.",
  },
};

const callOptions: PropDocs<Omit<AskReasonOptions, keyof ChangeReasonDialogOwnProps>> = {
  id: {
    type: "string",
    description:
      "While it has no answer, asking again with this id shows no second dialog: both get the answer.",
  },
  signal: { type: "AbortSignal", description: "Closes the dialog, as when the record has gone." },
  host: { type: "string", default: '"default"', description: "The name of the DialogHost." },
};

export default {
  kind: "component",
  id: "change-reason",
  title: "Reason for Change",
  description: "Asks why a value is changed before the change counts, from a list or in words.",
  category: "overlays",
  keywords: [
    "change reason",
    "audit reason",
    "why did you change this",
    "justification dialog",
    "reason for edit",
    "audit trail",
  ],
  imports: ["askReason", "ChangeReasonDialog"],
  clientUsage: true,
  usage:
    'const changes = [{ label: "Price", before: "12", after: "14" }];\n\nexport function Price() {\n  return (\n    <>\n      <ChangeReasonDialog changes={changes}>\n        <button type="button">Change price</button>\n      </ChangeReasonDialog>\n      <button type="button" onClick={() => askReason({ changes })}>\n        Ask in one line\n      </button>\n    </>\n  );\n}',
  examples: ["change-reason-basic", "change-reason-own-words", "change-reason-in-place"],
  exampleTitles: {
    "change-reason-own-words": "In one's own words, with the last reason",
    "change-reason-in-place": "In one line of code",
  },
  notes: [
    {
      id: "save",
      title: "It asks, you save",
      text: "It saves nothing by itself. Keep the reason with the change on your server, and ask there again for one: a browser can be passed by.",
    },
    {
      id: "call",
      title: "The call",
      text: "askReason needs one DialogHost in the app, as confirm does. It resolves with null for Escape, a press outside, the close button and Cancel. Two calls show one after the other.",
    },
  ],
  props: [
    { component: "ChangeReasonDialog", rows: ownProps, inherits: renderNote("div") },
    { component: "askReason", rows: callOptions },
  ],
  variants: { axes: { size: ["sm", "md", "lg"] } },
  keyboard: [
    { keys: "Tab", action: "Goes through the reasons, the field and the buttons." },
    { keys: "Arrow keys", action: "Choose a reason." },
    { keys: "Escape", action: "Closes it without a reason." },
  ],
  accessibility:
    "A dialog named by the question. The focus starts on the first reason and returns to what opened it. Save is never disabled: what is missing is said by the field, which gets the focus. A refusal from the server is read at once.",
} as const satisfies Item;
