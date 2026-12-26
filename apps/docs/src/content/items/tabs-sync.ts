import type { TabsSyncOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const tabsSyncProps: PropDocs<TabsSyncOwnProps> = {
  syncKey: {
    type: "string",
    description:
      'The name of the choice, such as "language". All sets with the same one show the same tab, on the page and in other windows.',
  },
  values: {
    type: "readonly string[]",
    description:
      "The values of all the tabs in this set. What is chosen elsewhere and isn't here leaves it alone.",
  },
  fallback: {
    type: "string",
    default: "the first of values",
    description: "The tab that is shown while nobody has chosen one.",
  },
  store: {
    type: '"local" | "session" | "cookie" | false',
    default: '"local"',
    description:
      "Where the choice is kept: local for good, session until the browser's tab is closed, cookie where a server can read it. false keeps the sets together until the page is left, and stores nothing.",
  },
  onValueChange: {
    type: "(value: string, details) => void",
    description:
      "Called when somebody picks a tab in this set, and not when it follows another one. details.cancel() leaves all of them as they are.",
  },
};

export default {
  kind: "component",
  id: "tabs-sync",
  title: "Synced Tabs",
  description: "Tabs that change together all over a site and remember the choice.",
  category: "navigation",
  keywords: [
    "tab groups",
    "linked tabs",
    "persistent tabs",
    "language switch",
    "code tabs",
    "documentation tabs",
  ],
  imports: ["TabsContent", "TabsList", "TabsSync", "TabsTrigger"],
  usage:
    'export function Install() {\n  return (\n    <TabsSync syncKey="computer" values={["windows", "macos"]}>\n      <TabsList aria-label="Your computer">\n        <TabsTrigger value="windows">Windows</TabsTrigger>\n        <TabsTrigger value="macos">macOS</TabsTrigger>\n      </TabsList>\n      <TabsContent value="windows">Open the installer.</TabsContent>\n      <TabsContent value="macos">Drag it into Applications.</TabsContent>\n    </TabsSync>\n  );\n}',
  examples: ["tabs-sync-basic", "tabs-sync-missing", "tabs-sync-code"],
  exampleTitles: {
    "tabs-sync-basic": "Two sets that follow each other",
    "tabs-sync-missing": "A set without one of the tabs",
    "tabs-sync-code": "One language for the whole page",
  },
  notes: [
    {
      id: "same-words",
      title: "The same words everywhere",
      text: "Nothing shows that sets belong together, so give all of them the same words in the same order. People then see at once why the others have changed.",
    },
    {
      id: "looks",
      title: "Looks",
      text: "`TabsSync` takes the place of `Tabs`, and everything inside stays as it is: the looks and sizes of `TabsList`, `TabsIndicator`, `TabsCount` and tabs from top to bottom.",
    },
    {
      id: "first-paint",
      title: "Right from the first paint",
      text: "A server can't see what is stored in a browser. It draws the fallback, and the stored choice takes its place once the page has loaded. Where that shows, keep the choice in a cookie, read it on the server and pass it as `fallback`.",
      code: 'import { headers } from "next/headers";\nimport { readRemembered } from "glowyx-ui";\n\nexport default async function Page() {\n  const cookies = (await headers()).get("cookie");\n  const language = readRemembered<string>(cookies, "glowyx-language");\n  return (\n    <TabsSync syncKey="language" store="cookie" fallback={language} values={["python", "go"]}>\n      …\n    </TabsSync>\n  );\n}',
    },
    {
      id: "command-snippet",
      title: "With Command Snippet",
      text: 'A `CommandSnippet` with the same `syncKey` goes along. Package managers have the key `"package-manager"` there, so tabs of your own with that key and the values npm, pnpm, yarn and bun follow every snippet.',
    },
  ],
  props: [
    {
      component: "TabsSync",
      rows: tabsSyncProps,
      inherits: everyPropOf("tabs", "Base UI Tabs"),
    },
  ],
  variants: null,
  accessibility:
    "The keys and roles of Tabs. The other sets change without a word to screen readers, as nobody asked about them, and the focus stays on the pressed tab. That tab keeps its place on the screen while the sets above it grow or shrink, as far as the page can scroll.",
} as const satisfies Item;
