import type { RecentRecordsOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<RecentRecordsOwnProps> = {
  records: {
    type: "RecentRecord[]",
    description:
      "`{ id, kind, title, href, detail?, at, pinned? }`, when the app keeps them. Without it they come from `storageKey`.",
  },
  storageKey: {
    type: "string",
    description: "Where the browser keeps them: the key that `useRecentRecords` writes.",
  },
  max: {
    type: "number",
    default: "20",
    description: "How many that aren't pinned are kept under `storageKey`.",
  },
  current: {
    type: "string | { id, kind }",
    description:
      "The record that is open now, which is left out: its `id`, with its kind where records of two kinds may share one.",
  },
  kinds: {
    type: "Record<string, { label: string; icon?: ReactNode }>",
    description: "The word and the icon of each kind.",
  },
  onPinnedChange: {
    type: "(id: string, pinned: boolean, record: RecentRecord) => void",
    description: "Called when one is pinned. With `records`, without it there is no pin.",
  },
  onRemove: {
    type: "(id: string, record: RecentRecord) => void",
    description: "Called when one is removed. With `records`, without it there is no cross.",
  },
  variant: {
    type: '"popover" | "list"',
    default: '"popover"',
    description: "A button that opens them, a sheet on a phone, or a list in the page.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The rows and the button." },
  locale: {
    type: "Intl.LocalesArgument",
    description: "For the numbers and times. Without it the reader's own.",
  },
  now: {
    type: "string | number | Date",
    description: "What the age of a record is counted from. Without it, the clock.",
  },
  labels: { type: "Partial<RecentRecordsLabels>", description: "The words." },
};

export default {
  kind: "component",
  id: "recent-records",
  title: "Recent Records",
  description: "The records one had open last, with the pinned ones on top and a search.",
  category: "navigation",
  keywords: ["recently viewed", "history of pages", "pinned items", "jump back", "quick access"],
  imports: ["RecentRecords"],
  usage: '<RecentRecords storageKey="my-app:recent" />',
  examples: ["recent-records-basic", "recent-records-pinned"],
  exampleTitles: { "recent-records-pinned": "A list in the page, kept by the app" },
  notes: [
    {
      id: "visit",
      title: "Say what was opened",
      text: "`useRecentRecords(key)` gives `visit`, `pin`, `remove`, `clear` and the records. Call `visit` in an effect of the page of a record. Visiting one again moves it up.",
    },
    {
      id: "sign-out",
      title: "Clear it on signing out",
      text: "The titles stay in this browser for whoever uses it next. Call `clear()` when somebody signs out, or put the person into the key.",
    },
    {
      id: "not-search",
      title: "Not a search in all the data",
      text: "The field looks among these records only. To search everything, use Command Palette.",
    },
  ],
  props: [{ component: "RecentRecords", rows: ownProps, inherits: renderNote("div") }],
  variants: { axes: { variant: ["popover", "list"], size: ["sm", "md"] } },
  keyboard: [
    { keys: "Tab", action: "Through the search, the links, the pins and the crosses." },
    { keys: "Escape", action: "Closes the popover, and goes back to its button." },
  ],
  accessibility:
    "Links in the lists Pinned and Lately. Each pin is a toggle button named Pin and the title, and each cross names it too. Pinning keeps the focus on the pin. After removing, the focus goes to the link of the next record. What was done is said once, and so is the number of matches while one searches. The kind and the detail describe each link.",
} as const satisfies Item;
