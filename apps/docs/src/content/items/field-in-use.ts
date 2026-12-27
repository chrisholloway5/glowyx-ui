import type { FieldInUseOwnProps, FieldInUsePerson } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<FieldInUseOwnProps & { className?: string }> = {
  by: {
    type: "{ id: string; name: string; src?: string } | null",
    default: "null",
    description: "Who else is typing in it now, from your server.",
  },
  children: { type: "ReactElement", description: "Required. The Field with its control." },
  releaseAfter: {
    type: "number",
    default: "20000",
    description: "Milliseconds without a key after which the field is let go.",
  },
  onClaim: {
    type: "() => void | Promise<boolean>",
    description:
      "Called with the first key or change. false, also later, refuses it: the typed text then stays beside.",
  },
  onRelease: {
    type: '(reason: "pause" | "blur" | "unmount" | "submit") => void',
    description: "Called when the field is let go again.",
  },
  onAsk: {
    type: "() => void",
    description: "Asks the other person for the field. Without it there is no button.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The size of the note and face." },
  labels: { type: "Partial<FieldInUseLabels>", description: "Its words, for another language." },
  className: classNameRow,
};

const personRows: PropDocs<FieldInUsePerson> = {
  id: { type: "string", description: "Required." },
  name: { type: "string", description: "Required." },
  src: { type: "string", description: "Their picture. Without one it shows their initials." },
};

export default {
  kind: "component",
  id: "field-in-use",
  title: "Field in Use",
  description: "Keeps a field for the person who types in it, and shows the others who that is.",
  category: "forms",
  keywords: ["field lock", "collaborative editing", "live editing", "someone is typing", "claim"],
  imports: ["FieldInUse", "Field", "FieldLabel", "Input"],
  clientUsage: true,
  usageImports: [{ from: "./api", names: ["lock", "claim", "release", "title", "setTitle"] }],
  usage:
    "<FieldInUse by={lock} onClaim={claim} onRelease={release}>\n  <Field>\n    <FieldLabel>Title</FieldLabel>\n    <Input value={title} onChange={(event) => setTitle(event.target.value)} />\n  </Field>\n</FieldInUse>",
  examples: ["field-in-use-basic", "field-in-use-several", "field-in-use-taken-back"],
  exampleTitles: {
    "field-in-use-basic": "Somebody else is typing",
    "field-in-use-several": "Several fields",
    "field-in-use-taken-back": "The server says no",
  },
  notes: [
    {
      id: "what-the-app-does",
      title: "What your app does",
      text: "It has no connection. Send `onClaim` and `onRelease` to your server, give `by` to everybody else, and pass their value to the control as it comes. When two claim at the same moment your server decides: answer the loser's `onClaim` with `false`, or give them `by`. The typed text stays beside the field and can be put back once it is free. It never joins two people's text.",
    },
    {
      id: "pause",
      title: "When it is let go",
      text: "After `releaseAfter` without a key, on leaving the field, on submit of the form and when it is taken away. A window that loses the focus releases nothing by itself: the pause does.",
    },
  ],
  props: [
    { component: "FieldInUse", rows: ownProps, inherits: renderNote("div") },
    { component: "FieldInUsePerson", rows: personRows },
  ],
  variants: { axes: { size: ["sm", "md"] } },
  keyboard: [
    {
      keys: "Tab",
      action: "Moves to the control, which also takes the focus while it is somebody else's.",
    },
  ],
  accessibility:
    "While somebody else types, the control is read-only, not disabled, and its description says who. With the focus in the field, each change of who has it is said once. When a button under the field goes, the focus stays in the field. A Select that is somebody else's does not open.",
} as const satisfies Item;
