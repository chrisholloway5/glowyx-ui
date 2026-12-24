import type { UseDraftOptions, UseDraftReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseDraftOptions<object>> = {
  key: {
    type: "string | undefined",
    description:
      'Names the draft: the form, and the record it is about, such as "order-1042". undefined while the form\'s own values are still loading.',
  },
  values: {
    type: "Values",
    description: "What the form holds now, as plain data. The form keeps its own state.",
  },
  version: {
    type: "string | number",
    default: "1",
    description:
      "Raise it when the form's fields change. A draft of another version is thrown away.",
  },
  maxAgeDays: {
    type: "number",
    default: "14",
    description: "An older draft is thrown away when the form is next opened.",
  },
  omit: {
    type: "(keyof Values)[]",
    description: "Fields that are never stored.",
  },
  store: {
    type: '"local" | "session"',
    default: '"local"',
    description: "local keeps it after the browser was closed, session until the tab is.",
  },
  wait: {
    type: "number",
    default: "800",
    description: "How long after the last change it is stored, in milliseconds.",
  },
};

const rows: PropDocs<UseDraftReturn<object>> = {
  found: {
    type: "{ values: Values; savedAt: number } | null",
    description:
      "The draft of an earlier visit, or of another tab, until it is answered. null on a server and in the first render.",
  },
  restore: {
    type: "() => Values",
    description: "Takes the offer: returns the values to put into the form.",
  },
  discard: {
    type: "() => void",
    description: "Turns the offer down and removes that draft.",
  },
  clear: {
    type: "() => void",
    description: "Removes the draft once the form was sent. Later changes are a new draft.",
  },
  savedAt: {
    type: "number | null",
    description:
      "When the form was last stored, as Date.now() counts. null while it isn't, also when the browser's store is full or forbidden.",
  },
};

export default {
  kind: "hook",
  id: "use-draft",
  title: "useDraft",
  description: "Keeps a half-filled form on the device and offers it back after a reload.",
  category: "hooks",
  keywords: ["autosave", "restore form", "unsaved changes", "localStorage", "form recovery"],
  imports: ["Button", "Textarea", "useDraft"],
  usageImports: [{ names: ["useState"], from: "react" }],
  usage:
    'export function Feedback() {\n  const [values, setValues] = useState({ text: "" });\n  const { found, restore, discard } = useDraft({ key: "feedback", values });\n\n  return (\n    <>\n      {found && (\n        <div role="status">\n          <Button onClick={() => setValues(restore())}>Continue your draft</Button>\n          <Button variant="outline" onClick={discard}>\n            Start again\n          </Button>\n        </div>\n      )}\n      <Textarea\n        aria-label="Feedback"\n        value={values.text}\n        onChange={(event) => setValues({ text: event.target.value })}\n      />\n    </>\n  );\n}',
  clientUsage: true,
  examples: ["use-draft-basic", "use-draft-private"],
  exampleTitles: { "use-draft-private": "Without the password" },
  notes: [
    {
      id: "ask",
      title: "It asks, and fills in nothing",
      text: "A form that quietly holds yesterday's values gets sent by mistake. So the hook only says what it `found`. Show it at the top of the form, with a button for each answer. Until people answer, the offer stays, also while they type. What they type is stored in place of the old draft, so a reload then offers that.",
    },
    {
      id: "sent",
      title: "After sending",
      text: "Call `clear` once the server has the form and before you leave the page, or the next visit offers what was sent already. `clearDraft(key)` does the same from anywhere, in both stores.",
      code: 'async function submit() {\n  await send(values);\n  clear();\n  router.push("/orders");\n}',
    },
    {
      id: "private",
      title: "What must not be stored",
      text: "A draft lies on the device as plain text, for everybody who uses that browser. Name passwords, card numbers and health data in `omit`. On shared computers take `session`, and remove drafts with `clearDraft` when people sign out.",
      code: 'useDraft({ key, values, omit: ["password", "cardNumber"] });',
    },
    {
      id: "loading",
      title: "A form that loads its values",
      text: "The first values that the hook sees are those that need no draft. If they come from a server, leave the `key` out until they are there: otherwise their arrival looks like a change.",
      code: 'useDraft({ key: order ? "order-" + order.id : undefined, values });',
    },
    {
      id: "plain",
      title: "Plain data only",
      text: "Drafts are stored as JSON. A `Date` comes back as text, so keep days as text, such as `2026-12-24`. Files can't be stored: say beside the field that they have to be chosen again.",
    },
    {
      id: "tabs",
      title: "One form in two tabs",
      text: "The tab that stored last wins, and the other one gets that draft in `found`.",
    },
  ],
  signature:
    "useDraft<Values extends object>(options: UseDraftOptions<Values>): UseDraftReturn<Values>",
  parameters: {
    "options.key": options.key,
    "options.values": options.values,
    "options.omit": options.omit,
    "options.store": options.store,
    "options.version": options.version,
    "options.maxAgeDays": options.maxAgeDays,
    "options.wait": options.wait,
  },
  returns: {
    type: "UseDraftReturn<Values>",
    description: "What was found, and the answers to it.",
    rows,
  },
  accessibility:
    'Give the offer `role="status"` and leave the focus where it is. Let each button say what it does: "Continue your draft" rather than "Yes". When people continue, move the focus to the first field that is still empty.',
  size: {
    limit: 1700,
    why: "A little over, for files, a second tab and a store that is full or forbidden.",
  },
} as const satisfies Item;
