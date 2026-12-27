import type { AlarmStripLabels, AlarmStripOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows0: PropDocs<AlarmStripOwnProps> = {
  alarms: {
    type: "Alarm[]",
    description:
      "What is on, each with id, title, severity and since; seenBy, endedAt, source and href when there are. Required.",
  },
  onSeen: { type: "(ids) => unknown", description: "Shows the Seen button." },
  onOpen: { type: "(id) => void", description: "Makes each title a button that opens it." },
  keepEnded: {
    type: "number",
    default: "10000",
    description: "For how many milliseconds an ended one stays to say it is fine.",
  },
  sticky: {
    type: "boolean",
    default: "true",
    description: "Stays at the top while the page scrolls.",
  },
  onAlarm: {
    type: "(alarm) => void",
    description:
      "Called once for each new one, to play a sound of your own. One that comes back within ten minutes is counted instead.",
  },
  showCalm: { type: "boolean", description: "Says that there are no alarms, in place of nothing." },
  updatedAt: { type: "string | number | Date", description: "When the data were last fetched." },
  staleAfter: {
    type: "number",
    default: "120000",
    description: "After how many milliseconds without news it says so.",
  },
  size: { type: '"md" | "lg"', default: '"md"', description: "The space and the letters." },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's",
    description: "The language of numbers and times.",
  },
  timeZone: {
    type: "string",
    default: "the visitor's",
    description: "The time zone the times are written in.",
  },
  now: {
    type: "string | number | Date",
    description: "The time on the server, for its HTML. After that the reader’s clock counts.",
  },
  labels: {
    type: "Partial<AlarmStripLabels>",
    description: "Its words, for another language. See the table below.",
  },
};

const rows1: PropDocs<AlarmStripLabels> = {
  region: { type: "string", default: "Alarms", description: "Names the strip." },
  severity: {
    type: "(severity) => string",
    default: "Critical, High, Low",
    description: "The word beside the icon.",
  },
  more: { type: "(count) => string", default: "and 3 more", description: "Opens the others." },
  seen: { type: "string", default: "Seen", description: "The button." },
  seenBy: { type: "(name) => string", default: "Seen by Ana", description: "Who has." },
  fine: {
    type: "(title) => string",
    default: "Pump 3 is fine again",
    description: "When one ended.",
  },
  said: {
    type: "(severity, title) => string",
    default: "Critical: Pump 3 stopped",
    description: "Read out for a new one.",
  },
  news: {
    type: "(count) => string",
    default: "12 new alarms",
    description: "Read out for several at once.",
  },
  again: {
    type: "(count) => string",
    default: "3 times in 10 min",
    description: "When one keeps coming.",
  },
  calm: { type: "string", default: "No alarms", description: "With showCalm." },
  stale: {
    type: "(minutes) => string",
    default: "No news for 4 min",
    description: "When the data are old.",
  },
  failed: {
    type: "string",
    default: "That didn’t work. Try again.",
    description: "When onSeen fails.",
  },
};

export default {
  kind: "component",
  id: "alarm-strip",
  title: "Alarm Strip",
  description:
    "The alarms that are on, the gravest unseen one first, until somebody has seen them.",
  category: "feedback",
  keywords: ["incident banner", "alerts bar", "acknowledge", "control room", "monitoring", "siren"],
  imports: ["AlarmStrip"],
  usage:
    'export function Alarms() {\n  return (\n    <AlarmStrip\n      alarms={[{ id: "1", title: "Pump 3 stopped", severity: "critical", since: "2026-05-04T10:00:00Z" }]}\n    />\n  );\n}',
  examples: ["alarm-strip-basic", "alarm-strip-several", "alarm-strip-cleared"],
  exampleTitles: {
    "alarm-strip-basic": "One alarm",
    "alarm-strip-several": "Several",
    "alarm-strip-cleared": "Fine again",
  },
  notes: [
    {
      id: "data",
      title: "What your app sends",
      text: "Send every alarm that is on, and an ended one with `endedAt`. Which ones were seen is yours to keep: set `seenBy` when `onSeen` is called.",
    },
  ],
  props: [
    { component: "AlarmStrip", rows: rows0, inherits: renderNote("div") },
    { component: "labels", rows: rows1 },
  ],
  variants: { axes: { size: ["md", "lg"] } },
  keyboard: [
    { keys: "Tab", action: "Moves to the title, the Seen button and the others." },
    { keys: "Enter", action: "Does what the button under the focus says." },
  ],
  accessibility:
    "A region called Alarms. A new alarm is read out at once and only once, an ended one politely. The severity is a word and a shape as well as a colour, and the order stands still while the pointer or the focus is in it, with a graver one named below.",
} as const satisfies Item;
