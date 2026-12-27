import type { QueueStatusLabels, QueueStatusOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows0: PropDocs<QueueStatusOwnProps> = {
  queues: {
    type: "QueueState[]",
    description:
      "Each with id, label, waiting, longest (since when the first waits), target in minutes and agents. Required.",
  },
  sort: {
    type: '"worst" | "data"',
    default: '"worst"',
    description: "The worst first, or as given.",
  },
  getHref: { type: "(id) => string", description: "Makes each queue a link." },
  onQueueClick: { type: "(id) => void", description: "Makes each queue a button." },
  updatedAt: { type: "string | number | Date", description: "When the data were last fetched." },
  staleAfter: {
    type: "number",
    default: "120000",
    description: "After how many milliseconds without news it says so.",
  },
  layout: {
    type: '"list" | "tiles"',
    default: '"list"',
    description: "Rows, or tiles side by side.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "The space and the letters." },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's",
    description: "The language of the numbers.",
  },
  now: {
    type: "string | number | Date",
    description: "The time on the server, for its HTML. After that the reader’s clock counts.",
  },
  labels: {
    type: "Partial<QueueStatusLabels>",
    description: "Its words, for another language. See the table below.",
  },
};

const rows1: PropDocs<QueueStatusLabels> = {
  waiting: {
    type: "(count, text) => string",
    default: "12 waiting",
    description: "How many wait.",
  },
  first: {
    type: "(minutes, text) => string",
    default: "the first for 8 minutes",
    description: "How long.",
  },
  target: { type: "(text) => string", default: "target 5", description: "The minutes aimed at." },
  free: { type: "(text) => string", default: "2 free", description: "Who can take one." },
  level: {
    type: "(level) => string",
    default: "Over target",
    description: "The word beside the icon.",
  },
  nobodyWaits: { type: "string", default: "Nobody waits", description: "An empty queue." },
  list: { type: "string", default: "Queues", description: "Names the list." },
  stale: {
    type: "(text) => string",
    default: "No news for 4 min",
    description: "When the data are old.",
  },
};

export default {
  kind: "component",
  id: "queue-status",
  title: "Queue Status",
  description: "How many wait in each queue, for how long, and who is free, the worst first.",
  category: "data-display",
  keywords: ["call centre", "wallboard", "waiting calls", "service level", "help desk"],
  imports: ["QueueStatus"],
  usage:
    'export function Queues() {\n  return (\n    <QueueStatus\n      queues={[{ id: "1", label: "Billing", waiting: 3, agents: { free: 1, busy: 4, away: 0 } }]}\n    />\n  );\n}',
  examples: ["queue-status-basic", "queue-status-wall"],
  exampleTitles: { "queue-status-basic": "A list", "queue-status-wall": "For a wall" },
  notes: [
    {
      id: "order",
      title: "The order",
      text: "Worst first is worked out again at most every ten seconds, and not while the pointer or the focus is in the list, so that a row does not move from under a press. A queue that comes meanwhile stands last.",
    },
  ],
  props: [
    { component: "QueueStatus", rows: rows0, inherits: renderNote("div") },
    { component: "labels", rows: rows1 },
  ],
  variants: { axes: { size: ["sm", "md", "lg"], layout: ["list", "tiles"] } },
  keyboard: [
    { keys: "Tab", action: "Moves to each queue that opens." },
    { keys: "Enter", action: "Opens it." },
  ],
  accessibility:
    "A list; each queue reads as one sentence with its state in words and a shape as well as a colour. Nothing is read out by itself.",
} as const satisfies Item;
