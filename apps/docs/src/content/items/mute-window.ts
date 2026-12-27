import type {
  MuteStripLabels,
  MuteStripOwnProps,
  MuteWindowDialogOwnProps,
  MuteWindowLabels,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows0: PropDocs<MuteWindowDialogOwnProps> = {
  scope: { type: "ReactNode", description: "What is muted, in words. Required." },
  onMute: {
    type: "(value) => unknown",
    description:
      "Called with { from, to, reason, exceptCritical }. from is null for now. A promise keeps it open. Required.",
  },
  children: { type: "ReactElement", description: "The button that opens it." },
  open: { type: "boolean", description: "Whether it is open." },
  defaultOpen: { type: "boolean", description: "Open at first." },
  onOpenChange: { type: "(open, details) => void", description: "Called when it opens or closes." },
  lengths: {
    type: "number[]",
    default: "[30, 60, 240, 1440]",
    description: "The lengths to choose from, in minutes.",
  },
  value: { type: "MuteValue", description: "The window to start from, to change one." },
  defaultValue: { type: "MuteValue", description: "The same, used once." },
  preview: {
    type: "(value, signal) => Promise<MutePreview>",
    description: "What such a window would have kept quiet.",
  },
  maxHours: { type: "number", default: "72", description: "The longest window allowed." },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's",
    description: "The language of the numbers.",
  },
  timeZone: {
    type: "string",
    default: "the visitor's",
    description: "The time zone in which From is meant.",
  },
  now: { type: "number | Date", description: "The time it is until the page is hydrated." },
  labels: {
    type: "Partial<MuteWindowLabels>",
    description: "Its words, for another language. See the table below.",
  },
};

const rows1: PropDocs<MuteStripOwnProps> = {
  from: { type: "number | string | Date", description: "When it starts. Required." },
  to: {
    type: "number | string | Date",
    description: "When it ends; after that the strip is gone. Required.",
  },
  by: { type: "string", description: "Who muted." },
  reason: { type: "string", description: "Why." },
  onEnd: { type: "() => unknown", description: "Shows a button that ends it." },
  onExtend: {
    type: "(minutes) => unknown",
    description: "Shows a button that makes it 30 minutes longer.",
  },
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
    type: "number | string | Date",
    description: "The time on the server, for its HTML. After that the reader’s clock counts.",
  },
  labels: {
    type: "Partial<MuteStripLabels>",
    description: "Its words, for another language. See the table below.",
  },
};

const rows2: PropDocs<MuteWindowLabels> = {
  title: { type: "string", default: "Mute alarms", description: "The heading." },
  length: { type: "string", default: "For how long", description: "Names the lengths." },
  lengthName: {
    type: "(minutes) => string",
    default: "30 min, 1 h, 1 day",
    description: "One length.",
  },
  from: { type: "string", default: "From (empty for now)", description: "Names the field." },
  reason: { type: "string", default: "Why", description: "Names the field." },
  exceptCritical: {
    type: "string",
    default: "Critical ones still ring",
    description: "Names the switch.",
  },
  preview: {
    type: "(total, critical) => string",
    default: "Yesterday it would have kept quiet 14 alarms, 0 of them critical",
    description: "What preview found.",
  },
  mute: { type: "string", default: "Mute", description: "The button." },
  cancel: { type: "string", default: "Cancel", description: "The other one." },
  noReason: { type: "string", default: "Say why", description: "Without a reason." },
  tooLong: {
    type: "(hours) => string",
    default: "At most 72 hours",
    description: "Over maxHours.",
  },
  past: {
    type: "string",
    default: "Choose a time that is still to come",
    description: "A start gone by.",
  },
  failed: {
    type: "string",
    default: "That didn’t work. Try again.",
    description: "When onMute fails.",
  },
};

const rows3: PropDocs<MuteStripLabels> = {
  planned: {
    type: "(time) => string",
    default: "Quiet from 22:00",
    description: "Before it starts.",
  },
  running: {
    type: "(time) => string",
    default: "Quiet until 23:00",
    description: "While it lasts.",
  },
  soon: {
    type: "(minutes) => string",
    default: "Ends in 10 min",
    description: "Read out near the end.",
  },
  over: {
    type: "string",
    default: "Alarms ring again",
    description: "Read out when the time is up.",
  },
  end: { type: "string", default: "End", description: "The button." },
  extend: { type: "(minutes) => string", default: "30 min longer", description: "The other one." },
  failed: {
    type: "string",
    default: "That didn’t work. Try again.",
    description: "When a handler fails.",
  },
};

export default {
  kind: "component",
  id: "mute-window",
  title: "Mute Window",
  description: "Keep alarms quiet for a set time, with a reason, and say so while it lasts.",
  category: "overlays",
  keywords: ["snooze", "maintenance window", "silence alerts", "do not disturb", "suppress"],
  imports: ["MuteWindowDialog", "Button"],
  usage:
    'export function Quiet() {\n  return (\n    <MuteWindowDialog scope="Pump house" onMute={() => {}}>\n      <Button>Mute</Button>\n    </MuteWindowDialog>\n  );\n}',
  clientUsage: true,
  examples: ["mute-window-basic", "mute-window-for-an-hour", "mute-window-would-have-rung"],
  exampleTitles: {
    "mute-window-basic": "Muting",
    "mute-window-for-an-hour": "While it lasts",
    "mute-window-would-have-rung": "What it would have kept quiet",
  },
  notes: [
    {
      id: "data",
      title: "What your app does",
      text: "Your server keeps the window and holds the notifications back. Overlapping windows are yours to decide. A window that is given from now counts from the press on Mute. When your app takes the strip away after End, move the focus to something sensible, such as the button that mutes.",
    },
  ],
  props: [
    { component: "MuteWindowDialog", rows: rows0 },
    { component: "MuteStrip", rows: rows1, inherits: renderNote("div") },
    { component: "labels", rows: rows2 },
    { component: "labels of MuteStrip", rows: rows3 },
  ],
  variants: { axes: { actions: ["none", "end", "end and longer"] } },
  keyboard: [
    { keys: "Tab", action: "Moves through the lengths, the fields and the buttons." },
    { keys: "Arrow keys", action: "Choose a length." },
    { keys: "Escape", action: "Closes without muting." },
  ],
  accessibility:
    "A dialog with labelled fields; a missing reason is said and gets the focus. While muted, a line says until when, and that the end is near and that it is over are read out once each.",
} as const satisfies Item;
