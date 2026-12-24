import type { UseDismissedOptions, UseDismissedReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseDismissedOptions> = {
  version: {
    type: "string | number",
    description: "Another version than the one that was closed shows the thing again.",
  },
  days: {
    type: "number",
    description: "How many days it stays closed. Without it, for good.",
  },
  until: {
    type: "Date",
    description: "After this moment it counts as dismissed for everybody.",
  },
  store: {
    type: '"local" | "session" | "cookie" | RememberedStore',
    default: '"local"',
    description: "Where it is remembered, as in useRemembered.",
  },
  serverValue: {
    type: "boolean",
    description:
      "Whether the server has read that it is dismissed. known is then true from the start, on the server too.",
  },
};

const rows: PropDocs<UseDismissedReturn> = {
  dismissed: { type: "boolean", description: "true once somebody closed it, or until is over." },
  known: {
    type: "boolean",
    description:
      "false on a server, and until the stored answer has been read. Draw nothing before that.",
  },
  dismiss: { type: "() => void", description: "Closes it, now and at the next visits." },
  restore: { type: "() => void", description: "Brings it back." },
};

export default {
  kind: "hook",
  id: "use-dismissed",
  title: "useDismissed",
  description: "Remembers that somebody closed a thing, and when it may come back.",
  category: "hooks",
  keywords: ["close banner", "don't show again", "hide forever", "announcement", "dismiss", "tips"],
  imports: ["Button", "useDismissed"],
  usage:
    'export function MovingNotice() {\n  const { dismissed, known, dismiss } = useDismissed("moving-notice");\n\n  if (!known || dismissed) return null;\n  return (\n    <p>\n      We are moving to Mill Lane in June. <Button onClick={dismiss}>Close</Button>\n    </p>\n  );\n}',
  clientUsage: true,
  examples: ["use-dismissed-basic", "use-dismissed-again"],
  exampleTitles: {
    "use-dismissed-basic": "A notice that stays closed",
    "use-dismissed-again": "A way to bring it back",
  },
  notes: [
    {
      id: "known",
      title: "Wait until it is known",
      text: "Draw it only when `known && !dismissed`. Without `known`, a notice that was closed yesterday shows for a moment on every page.",
    },
    {
      id: "come-back",
      title: "When it comes back",
      text: "With a new `version`, after its `days`, or by `restore()`. Pieces with the same key go together, in other tabs too. Without a key it stays closed for as long as the component is there.",
    },
    {
      id: "server",
      title: "In the server's HTML",
      text: "Remember it in a cookie, read it with `readRemembered`, and pass the answer as `serverValue`: the notice is then in the first HTML, or isn't, and the page doesn't jump. With `until`, take care of that moment on the server too.",
      code: 'const cookies = (await headers()).get("cookie");\nconst closed = readRemembered(cookies, "moving-notice") === true;\n\n// In the notice:\nuseDismissed("moving-notice", { store: "cookie", serverValue: closed });',
    },
  ],
  signature:
    "useDismissed(key: string | undefined, options?: UseDismissedOptions): UseDismissedReturn",
  parameters: {
    key: { type: "string | undefined", description: "The name it is remembered under." },
    "options.version": options.version,
    "options.days": options.days,
    "options.until": options.until,
    "options.store": options.store,
    "options.serverValue": options.serverValue,
  },
  returns: {
    type: "UseDismissedReturn",
    description: "Whether it is closed, and what changes that.",
    rows,
  },
  accessibility:
    "When the button that closes it goes with it, move the focus to something that stays. Don't move it when the thing appears.",
} as const satisfies Item;
