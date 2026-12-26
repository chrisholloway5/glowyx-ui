import type {
  TimelineEntry,
  TimelineItemOwnProps,
  TimelineLabels,
  TimelineOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const line = '"solid" | "dashed" | "none"';
const state = '"done" | "current" | "upcoming" | "error"';

const props: PropDocs<TimelineOwnProps> = {
  items: {
    type: "readonly TimelineEntry[]",
    description:
      "The entries as data, in the order they should stand in. Or put TimelineItems in it.",
  },
  orientation: {
    type: '"vertical" | "horizontal"',
    default: '"vertical"',
    description: "Side by side, it scrolls when there is no room for all.",
  },
  align: {
    type: '"start" | "end" | "alternate"',
    default: '"start"',
    description:
      "Where the line stands in a vertical one: at the start, at the end, or in the middle with the entries on either side in turn, for which it needs 40rem of room.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The size of the text, 13, 14 or 16px, and of the markers.",
  },
  marker: {
    type: '"dot" | "ring" | "icon"',
    default: '"dot"',
    description:
      "A filled dot, a ring, or a disk with room for an icon. It is icon by itself when one of the items has an icon.",
  },
  line: { type: line, default: '"solid"', description: "The line between the markers." },
  label: {
    type: "string",
    description:
      'What it shows, such as "Your order". Read to screen readers. A horizontal one is a "Timeline" without it.',
  },
  labels: {
    type: "Partial<TimelineLabels>",
    description: "The words for the states of the items, read before their titles.",
  },
};

const entry: PropDocs<TimelineEntry> = {
  id: { type: "string", description: "Names the entry among the others. Required." },
  title: { type: "ReactNode", description: "What happened. Required." },
  time: { type: "ReactNode", description: 'As people read it: "24 December, 14:00".' },
  dateTime: {
    type: "string",
    description: 'The same time for machines: "2026-12-24T14:00".',
  },
  description: { type: "ReactNode", description: "More about it, in quiet text." },
  state: { type: state, description: "How far it is. An event without one is grey." },
  icon: {
    type: "ReactNode",
    description: "Stands in the marker: an icon, a number or an Avatar.",
  },
  connector: { type: line, description: "Changes the line after it." },
};

const labels: PropDocs<TimelineLabels> = {
  done: { type: "string", default: '"Done"', description: "What is behind us." },
  current: { type: "string", default: '"Current"', description: "Where things stand." },
  upcoming: { type: "string", default: '"To come"', description: "What is ahead." },
  error: { type: "string", default: '"Failed"', description: "What went wrong." },
};

const itemProps: PropDocs<TimelineItemOwnProps> = {
  state: entry.state,
  stateLabel: {
    type: "string",
    description:
      'What the state says to screen readers, before the title. Default "Done", "Current", "To come" or "Failed".',
  },
  connector: {
    type: line,
    description: "Changes the line after it. Default: the timeline's.",
  },
};

export default {
  kind: "component",
  id: "timeline",
  title: "Timeline",
  description: "Events in order along a line: an order's journey, a history, a plan.",
  category: "data-display",
  keywords: ["history", "steps", "order tracking", "roadmap", "milestones", "activity", "events"],
  imports: ["Timeline"],
  usage:
    'export function Order() {\n  return (\n    <Timeline\n      label="Your order"\n      items={[\n        { id: "paid", title: "Paid", time: "Monday", state: "done" },\n        { id: "sent", title: "On its way", state: "current" },\n        { id: "there", title: "Delivered", state: "upcoming" },\n      ]}\n    />\n  );\n}',
  examples: ["timeline-order", "timeline-history", "timeline-alternate", "timeline-horizontal"],
  exampleTitles: {
    "timeline-order": "An order",
    "timeline-history": "A history with people",
    "timeline-alternate": "On either side",
  },
  notes: [
    {
      id: "parts",
      title: "Data or parts",
      text: "`items` is the short way. Where an entry holds more, such as a button, a Collapsible or a card, put a `TimelineItem` with a `TimelineMarker` and a `TimelineContent` in the Timeline. Everything that belongs to the entry goes in the `TimelineContent`.",
      code: '<Timeline marker="icon">\n  <TimelineItem state="done">\n    <TimelineMarker>\n      <PenIcon />\n    </TimelineMarker>\n    <TimelineContent>\n      <TimelineTitle>Signed</TimelineTitle>\n      <TimelineTime dateTime="2026-12-18">18 December</TimelineTime>\n    </TimelineContent>\n  </TimelineItem>\n</Timeline>',
    },
    {
      id: "marker-size",
      title: "Larger markers",
      text: "All markers of a timeline have one size, which keeps the line straight. For large pictures set it on the Timeline.",
      code: '<Timeline marker="icon" className="[--glowyx-timeline-marker:2.5rem]">…</Timeline>',
    },
    {
      id: "order",
      title: "Newest first",
      text: "The entries stand in the order you give them. When the newest comes first, add `reversed`, which tells machines that the list counts down.",
    },
  ],
  props: [
    { component: "Timeline", rows: props, inherits: partsNote },
    { component: "TimelineEntry", rows: entry },
    { component: "TimelineLabels", rows: labels },
    { component: "TimelineItem", rows: itemProps },
  ],
  variants: {
    axes: {
      orientation: ["vertical", "horizontal"],
      align: ["start", "end"],
      marker: ["dot", "ring", "icon"],
      size: ["sm", "md", "lg"],
      line: ["solid", "dashed", "none"],
    },
    except: [
      {
        when: { orientation: ["horizontal"], align: ["end"] },
        why: "align is for a vertical one. Its third value, alternate, needs more room than this table has: see the example.",
      },
      {
        when: { line: ["none"], marker: ["dot", "ring"] },
        why: "Without a line, small marks look like a list with bullets.",
      },
    ],
  },
  accessibility:
    'An ordered list, so a screen reader says how many events there are and which one it is at. The state is read before the title: "Current, On its way". The current event has aria-current="step". Times with dateTime are time elements. The markers hold no words of their own: an icon that tells something the text doesn\'t needs a label. A horizontal timeline is a stop of the Tab key while it scrolls, and only then.',
  motion:
    "Nothing moves by itself. A horizontal one starts with the current event in sight, without moving the page.",
  variables: [
    {
      name: "--glowyx-timeline-mark-size",
      default: "0.75rem",
      description: "How large the mark of an entry is.",
      part: "timeline-marker",
    },
    {
      name: "--glowyx-timeline-gap",
      default: "1.5rem",
      description: "The space between two entries.",
      part: "timeline-item",
    },
    {
      name: "--glowyx-timeline-done-fill",
      type: "color",
      default: "var(--primary)",
      description:
        "The mark and the line of what is done, and the edge of the mark of what is going on.",
      part: ["timeline-item", "timeline-marker"],
    },
  ],
} as const satisfies Item;
