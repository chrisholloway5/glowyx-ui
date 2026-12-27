import type { ChangedBarOwnProps, ChangedPartOwnProps, ChangedSinceVisitOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rootRows: PropDocs<ChangedSinceVisitOwnProps & { className?: string }> = {
  lastVisit: {
    type: "string | number | Date | null",
    description: "When the reader was last here, from your server. null on the first visit.",
  },
  rememberKey: {
    type: "string",
    description: "The record. Without lastVisit the visit is kept on the device under this key.",
  },
  onSeen: {
    type: "(at: number) => void",
    description:
      "Called when everything counts as seen, with the time on the device, or that of a newer change on the page.",
  },
  seenAfter: {
    type: '"visit" | "press"',
    default: '"visit"',
    description: "press counts it as seen only after Mark all as seen.",
  },
  locale: { type: "Intl.LocalesArgument", description: "The language of the dates." },
  timeZone: { type: "string", description: "Whose days the dates are." },
  now: { type: "string | number | Date", description: "The time now, for tests and examples." },
  labels: {
    type: "Partial<ChangedSinceVisitLabels>",
    description: "Its words, for another language.",
  },
  className: classNameRow,
};

const partRows: PropDocs<ChangedPartOwnProps & { render?: unknown }> = {
  id: { type: "string", description: "Required. Its name among the parts, once." },
  changedAt: { type: "string | number | Date | null", description: "When it last changed." },
  by: { type: "string", description: "Who changed it." },
  label: { type: "string", description: "What the bar calls it. Without one, its id." },
  render: renderRow,
};

const barRows: PropDocs<ChangedBarOwnProps> = {
  sticky: {
    type: "boolean",
    default: "false",
    description: "Stays at the top while the page scrolls.",
  },
};

export default {
  kind: "component",
  id: "changed-since-visit",
  title: "Changed Since Last Visit",
  description:
    "Marks what is new on a page since you last saw it, and leads from change to change.",
  category: "data-display",
  keywords: ["what changed", "new since last visit", "unread changes", "change markers", "review"],
  imports: ["ChangedSinceVisit", "ChangedBar", "ChangedPart"],
  usageImports: [{ from: "./api", names: ["order"] }],
  usage:
    '<ChangedSinceVisit rememberKey="order-4211">\n  <ChangedBar sticky />\n  <ChangedPart id="address" label="Address" changedAt={order.addressChangedAt} by="Ana">\n    <p>{order.address}</p>\n  </ChangedPart>\n</ChangedSinceVisit>',
  examples: [
    "changed-since-visit-basic",
    "changed-since-visit-next-change",
    "changed-since-visit-days-ago",
  ],
  exampleTitles: {
    "changed-since-visit-basic": "Marked parts",
    "changed-since-visit-next-change": "A change while you read",
    "changed-since-visit-days-ago": "Nothing new since",
  },
  notes: [
    {
      id: "what-the-app-does",
      title: "What your app does",
      text: "It compares no texts: give each part `changedAt`. The time of the last visit comes from `lastVisit`, or is kept on the device under `rememberKey`. It is read once when the page opens, so the marks stay while the new visit is stored. The server knows nothing of the device, so its HTML has no marks then.",
    },
    {
      id: "what-counts-as-a-visit",
      title: "What counts as a visit",
      text: 'Opening the page does, and so does loading it again: the marks are gone then. Where people must not miss a change, take `seenAfter="press"`, which waits for Mark all as seen. Only the first visit counts at once, as nothing is marked then. On a computer that several people use, put the account into `rememberKey`, as in `order-4211-ana`. When only `lastVisit` tells one record from the next, give the record\'s id as `key`.',
    },
    {
      id: "two-clocks",
      title: "Two clocks",
      text: "The clock of a device may be minutes from your server's. On the device it therefore also keeps the newest change that was on the page, and goes by that. With `lastVisit`, store the time of your own server when `onSeen` is called, not the browser's.",
    },
  ],
  props: [
    { component: "ChangedSinceVisit", rows: rootRows, inherits: renderNote("div") },
    { component: "ChangedPart", rows: partRows, inherits: renderNote("div") },
    { component: "ChangedBar", rows: barRows, inherits: renderNote("div") },
  ],
  variants: null,
  keyboard: [
    { keys: "Tab", action: "Moves to Previous, Next and Mark all as seen." },
    {
      keys: "Enter or Space",
      action: "On Next or Previous, moves to that part. After the last comes the first.",
    },
  ],
  accessibility:
    "The bar is a group named by the date of the last visit. Next moves the focus to the part and says which of how many, its name, the day and who. Each changed part says so in text. When the focused part or button goes, the focus goes to the bar.",
  motion: "The marks fade once seen. With reduced motion they change at once.",
} as const satisfies Item;
