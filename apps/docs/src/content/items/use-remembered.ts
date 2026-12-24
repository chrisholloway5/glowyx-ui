import type { UseRememberedOptions, UseRememberedReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseRememberedOptions<unknown>> = {
  defaultValue: { type: "T", description: "The value while nothing is stored. Required." },
  version: {
    type: "string | number",
    description:
      "Raise it when the value means something else than before: what another version stored counts as absent.",
  },
  days: {
    type: "number",
    description:
      "How many days a value counts after it was stored. Without it, for good. Browsers keep a cookie for 400 days at most.",
  },
  store: {
    type: '"local" | "session" | "cookie" | RememberedStore',
    default: '"local"',
    description:
      "Where it is stored: local for good, session until the tab is closed, cookie where a server can read it, or an object of your own with get, set and subscribe.",
  },
  parse: {
    type: "(raw: unknown) => T | undefined",
    description:
      "Checks what was stored, and gives it its type. undefined makes it count as absent. What is stored can come from an older version of your app, so check it.",
  },
  serverValue: {
    type: "T",
    description:
      "What the server has read, for the first render. known is then true from the start, on the server too.",
  },
};

const rows: PropDocs<UseRememberedReturn<unknown>> = {
  value: { type: "T", description: "The stored value, or defaultValue." },
  setValue: {
    type: "(next: T | ((last: T) => T)) => void",
    description: "Changes the value at once, and stores it 200 ms later or when the page is left.",
  },
  forget: {
    type: "() => void",
    description: "Takes away what is stored: the value is defaultValue again.",
  },
  known: {
    type: "boolean",
    description: "false on a server, and until the stored answer has been read.",
  },
};

export default {
  kind: "hook",
  id: "use-remembered",
  title: "useRemembered",
  description: "Remembers a small choice, such as a panel's width, over visits and tabs.",
  category: "hooks",
  keywords: ["local storage", "session storage", "cookie", "persist state", "preferences", "save"],
  imports: ["Button", "useRemembered"],
  usage:
    'export function Filters() {\n  const { value: open, setValue: setOpen } = useRemembered("filters-open", {\n    defaultValue: true,\n  });\n\n  return (\n    <Button aria-expanded={open} onClick={() => setOpen(!open)}>\n      Filters\n    </Button>\n  );\n}',
  clientUsage: true,
  examples: ["use-remembered-basic", "use-remembered-width", "use-remembered-account"],
  exampleTitles: {
    "use-remembered-basic": "A choice of view",
    "use-remembered-width": "The width of a panel",
    "use-remembered-account": "Kept in the person's account",
  },
  notes: [
    {
      id: "known",
      title: "Before the answer is known",
      text: "A server can't see the browser's storage, so its HTML shows `defaultValue` and `known` is false. Right after hydration the stored value takes its place. Draw a thing only once it is `known` if it would be wrong to show it for a moment. For something that people close there is `useDismissed`.",
    },
    {
      id: "no-motion",
      title: "No slide on load",
      text: "While a stored value takes its place, `<html>` has the attribute `data-restoring` until the page has been painted once. Leave out transitions there, or a panel slides to its width on every visit.",
      code: '<aside className="transition-[width] in-data-restoring:transition-none" style={{ width }} />',
    },
    {
      id: "server",
      title: "Right from the first paint, with a server",
      text: "Store it in a cookie, and read the cookie in a server component. Give both sides the same `version`, `days` and `parse`. If you copied the source, `readRemembered` is in `@/lib/remembered`.",
      code: 'import { headers } from "next/headers";\nimport { readRemembered } from "glowyx-ui";\n\nexport default async function Layout() {\n  const cookies = (await headers()).get("cookie");\n  const width = readRemembered<number>(cookies, "panel-width") ?? 240;\n  // In Panel: useRemembered("panel-width", { defaultValue: 240, store: "cookie", serverValue: width })\n  return <Panel serverWidth={width} />;\n}',
    },
    {
      id: "script",
      title: "Right from the first paint, on a static page",
      text: '`rememberedScript` gives the text of a small script for the `<head>`. For each key that has a value it puts an attribute on `<html>`, such as `data-remembered-filters-open="false"`, so that CSS can show the right thing at once. The hook then keeps an attribute that is there true, but adds none, so use it only for what would jump before React runs. Give a key its `version`, `days` and `store` when the hook has them: `{ key, version: 2 }`. Capitals in a key become small letters, and other signs a hyphen. With a Content Security Policy the script needs your nonce.',
      code: '<html lang="en" suppressHydrationWarning>\n  <head>\n    <script dangerouslySetInnerHTML={{ __html: rememberedScript(["filters-open"]) }} />\n  </head>\n  <body>{children}</body>\n</html>',
    },
    {
      id: "own-store",
      title: "A store of your own",
      text: "`get` may answer later: `known` stays false until then, for 3 seconds at most. Create the store outside your components. Another store is taken up only together with another key, so where people can change accounts on one page, put the account's id in the key. `set` is called again only when the last call has finished, or when the page is left. It gets `null` when the value is forgotten.",
      code: 'const account: RememberedStore = {\n  get: async (key) => (await fetch("/api/settings/" + key)).text(),\n  set: (key, text) => fetch("/api/settings/" + key, { method: "PUT", body: text, keepalive: true }),\n};',
    },
    {
      id: "limits",
      title: "What to store",
      text: "Anything that JSON can hold, and little of it: a cookie takes about 4,000 characters. A Date comes back as text, so turn it back in `parse`. When storage is full or forbidden, the value lasts until the page is left. Without a key nothing is stored, and the hook is plain state. Don't store secrets: every script on the page can read them.",
    },
  ],
  signature:
    "useRemembered<T>(key: string | undefined, options: UseRememberedOptions<T>): UseRememberedReturn<T>",
  parameters: {
    key: {
      type: "string | undefined",
      description:
        "The name it is stored under. Pieces with the same key and store follow each other, in other tabs too.",
    },
    "options.defaultValue": options.defaultValue,
    "options.store": options.store,
    "options.version": options.version,
    "options.days": options.days,
    "options.parse": options.parse,
    "options.serverValue": options.serverValue,
  },
  returns: {
    type: "UseRememberedReturn<T>",
    description: "The value, and what changes it.",
    rows,
  },
  accessibility:
    "Don't move the focus when something appears because `known` turned true: nobody asked for it.",
  size: {
    limit: 2000,
    why: "It holds three browser stores, stores that answer late, and what to do when either fails.",
  },
} as const satisfies Item;
