import type { SaveStatusOwnProps, UseAutosaveOptions, UseAutosaveReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const statusProps: PropDocs<SaveStatusOwnProps> = {
  status: {
    type: '"idle" | "pending" | "saving" | "saved" | "error" | "offline"',
    description: "What useAutosave says, or your own state. idle shows nothing.",
  },
  savedAt: {
    type: "number | Date | string | null",
    description:
      "When it was saved last. Two seconds after a save the time stands beside the word, and the day too when it isn't today.",
  },
  onRetry: {
    type: "() => void",
    description: "Shows a button beside an error, and is called when somebody presses it.",
  },
  variant: {
    type: '"inline" | "icon" | "badge"',
    default: '"inline"',
    description:
      "An icon with words, the icon alone in a place that keeps its size, or both in a pill for a page's header.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "13px text with 14px icons, or 14px with 16px.",
  },
  labels: {
    type: "{ pending, saving, saved, savedAt, error, offline, retry }",
    description:
      'The words, for another language or to say what went wrong. savedAt is a function of the time. Defaults: "Not saved yet", "Saving…", "Saved", "Saved 10:42", "Not saved", "Offline, not saved yet", "Try again".',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "How the time is written. Default: that of DateSettingsProvider, else the visitor's.",
  },
  timeZone: {
    type: "string",
    description: "Default: that of DateSettingsProvider, else the visitor's.",
  },
};

const options: PropDocs<UseAutosaveOptions<unknown>> = {
  value: {
    type: "T | undefined",
    description:
      "What the page holds now. undefined while it is still loading: the first other value counts as saved.",
  },
  save: {
    type: "(value: T, signal: AbortSignal) => Promise<void>",
    description: "Sends the value, and rejects when that failed. Hand the signal on to fetch.",
  },
  delay: {
    type: "number",
    default: "800",
    description:
      "How long nothing has to change before it is saved, in milliseconds. Somebody who never pauses has it saved every ten seconds.",
  },
  isEqual: {
    type: "(a: T, b: T) => boolean",
    description:
      "Whether two values are the same. Default: by what is in them for lists, dates and plain objects, else Object.is.",
  },
  enabled: {
    type: "boolean",
    default: "true",
    description: "false holds changes back, such as while they are wrong.",
  },
  savedAt: {
    type: "number | Date | string | null",
    description:
      "When the record was last saved, if the server says so. The status then begins with saved instead of idle.",
  },
  online: {
    type: "boolean",
    description:
      "Whether the server can be reached, such as from a useConnection that asks it. Default: what the browser says.",
  },
  shouldRetry: {
    type: "(error: unknown) => boolean",
    description:
      "Whether to try again by itself after this error. Say no where it can't get better, as for a 422. Default: always.",
  },
};

const returns: PropDocs<UseAutosaveReturn> = {
  status: {
    type: '"idle" | "pending" | "saving" | "saved" | "error" | "offline"',
    description:
      "pending waits for a pause in typing, offline for the network. error: the last try failed, and the change is still only on the page.",
  },
  savedAt: {
    type: "number | null",
    description: "When the last save came through, as Date.now() counts. null before that.",
  },
  error: { type: "unknown", description: "What the last save was rejected with, or null." },
  retry: {
    type: "() => Promise<boolean>",
    description: "Tries again now. Resolves with whether everything is saved.",
  },
  flush: {
    type: "() => Promise<boolean>",
    description:
      "Saves what waits now, as before publishing. Resolves with whether everything is saved.",
  },
};

export default {
  kind: "component",
  id: "save-status",
  title: "Save Status",
  description: "Says that a field or page saves itself: saving, saved, or not saved with a retry.",
  category: "forms",
  keywords: ["autosave", "useAutosave", "saving indicator", "saved", "unsaved changes", "retry"],
  imports: ["Input", "SaveStatus", "useAutosave"],
  usageImports: [{ names: ["useState"], from: "react" }],
  usage:
    'async function saveTitle(title: string, signal: AbortSignal) {\n  const response = await fetch("/api/title", { method: "PUT", body: title, signal });\n  if (!response.ok) throw new Error(response.statusText);\n}\n\nexport function Title() {\n  const [title, setTitle] = useState("Untitled");\n  const { status, savedAt, retry } = useAutosave({ value: title, save: saveTitle });\n  return (\n    <>\n      <Input aria-label="Title" value={title} onValueChange={setTitle} />\n      <SaveStatus status={status} savedAt={savedAt} onRetry={retry} />\n    </>\n  );\n}',
  clientUsage: true,
  examples: ["save-status-field", "save-status-page", "save-status-switch", "save-status-offline"],
  exampleTitles: {
    "save-status-field": "One field",
    "save-status-page": "A whole document",
    "save-status-switch": "A switch that goes back",
    "save-status-offline": "Without a network",
  },
  notes: [
    {
      id: "when",
      title: "When it saves",
      text: "`useAutosave` saves once nothing has changed for `delay`, when a field loses the focus, when the tab is hidden or closed, and when the component goes. One request runs at a time. What changes meanwhile waits and goes out as one, so an older answer never overwrites a newer text. Until all is saved the browser asks before the page closes.",
    },
    {
      id: "failure",
      title: "When saving fails",
      text: "What was typed stays. The hook tries again after about 2, 8 and 30 seconds, then waits for the button, another change or the reader's return to the tab. `fetch` doesn't reject when the server answers with an error, so look at `response.ok` and throw. For errors that stay, such as a name that is taken, return `false` from `shouldRetry` and say the reason in `labels.error`.",
      code: '<SaveStatus\n  status={status}\n  onRetry={retry}\n  labels={error instanceof NameTaken ? { error: "This name is taken" } : undefined}\n/>',
    },
    {
      id: "loading",
      title: "Records from a server",
      text: "Pass `undefined` as the `value` until the record is there. The first value after that counts as saved. When the page changes to another record, give the component that uses the hook another `key`: what waits for the old one is saved as it goes.",
      code: "<Editor key={note.id} note={note} />",
    },
    {
      id: "leaving",
      title: "Links within the app",
      text: 'A link of your router only unmounts the component, and what waits is sent then. A page that has an error would lose its text all the same: ask first with `useLeaveGuard(status === "error")`. For a request that has to outlive a closed tab, pass `keepalive: true` to `fetch`.',
    },
    {
      id: "form",
      title: "Not for every form",
      text: "Save by itself what can be changed back as easily: a name, a note, a setting. An order or a payment needs a button, and so do fields that are only right together.",
    },
  ],
  props: [
    {
      component: "UseAutosaveOptions",
      rows: options,
    },
    {
      component: "UseAutosaveReturn",
      rows: returns,
    },
    {
      component: "SaveStatus",
      rows: { ...statusProps, className: classNameRow },
      inherits: renderNote("span"),
    },
  ],
  variants: {
    axes: {
      variant: ["inline", "icon", "badge"],
      size: ["sm", "md"],
      status: ["pending", "saving", "saved", "error", "offline"],
    },
  },
  keyboard: [{ keys: "Enter or Space", action: "On the button, tries to save again." }],
  accessibility:
    'A screen reader hears the first "Saved" and each new trouble, not every save. A try that somebody asked for with the button always gets an answer. While it runs, the button keeps the focus, and once it has helped the focus stays on the status. With variant="icon" the words are there for screen readers, and as a tooltip for a mouse. Use it where the words stand elsewhere on the page too.',
  motion:
    "The tick of a new save draws itself once in 300 ms, and the spinner turns only while a save takes longer than 400 ms. With reduced motion both stand still.",
  size: {
    limit: 3700,
    why: "It holds two things that belong together: the sign, and the hook that saves, with its queue, its retries and the ways a page can be left.",
  },
} as const satisfies Item;
