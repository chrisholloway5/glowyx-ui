import type { RecordViewersHereProps, RecordViewersOwnProps, Viewer } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<RecordViewersOwnProps> = {
  viewers: {
    type: "Viewer[]",
    default: "[]",
    description: "Who has the record open now, from your app.",
  },
  self: { type: "string", description: "The reader's own id, which is never listed." },
  parts: { type: "Record<string, string>", description: "The names of the parts, by their id." },
  onGoTo: {
    type: "(part: string, viewer: Viewer) => void",
    description: "Goes to where somebody is: your app scrolls. Without it there is no button.",
  },
  max: { type: "number", default: "4", description: "How many faces are drawn." },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "The size of the faces." },
  announce: {
    type: "boolean",
    default: "false",
    description:
      "Says who begins to write in the reader's own part, one in ten seconds at most. Another one waits, and is said if they still write.",
  },
  locale: { type: "Intl.LocalesArgument", description: "The language of lists and times." },
  now: {
    type: "string | number | Date",
    description: "The time on the server, so that its HTML says how long ago already.",
  },
  labels: { type: "Partial<RecordViewersLabels>", description: "Its words, for another language." },
};

const viewerRows: PropDocs<Viewer> = {
  id: {
    type: "string",
    description:
      "Required. The person. Who is there in two tabs may be given twice, and is drawn once.",
  },
  name: { type: "string", description: "Required." },
  src: { type: "string", description: "Their picture. Without one it shows their initials." },
  doing: { type: '"reading" | "writing"', description: "Required." },
  part: { type: "string", description: "The part they are in, as a key of parts." },
  since: { type: "string | number | Date", description: "Since when they are there." },
  idle: { type: "boolean", description: "They are away: dimmed, and said so." },
};

const hereRows: PropDocs<
  Pick<
    RecordViewersHereProps,
    "part" | "viewers" | "self" | "size" | "locale" | "labels" | "className" | "render"
  >
> = {
  part: { type: "string", description: "Required. The part it stands beside." },
  viewers: {
    type: "Viewer[]",
    description: "Only outside a RecordViewers: inside one they are taken from it.",
  },
  self: { type: "string", description: "The reader's own id, with viewers of its own." },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"sm"',
    description: "The size of the faces. Inside a RecordViewers, its size.",
  },
  locale: { type: "Intl.LocalesArgument", description: "The language of the list of names." },
  labels: { type: "Partial<RecordViewersLabels>", description: "Its words." },
  className: classNameRow,
  render: renderRow,
};

export default {
  kind: "component",
  id: "record-viewers",
  title: "Record Viewers",
  description: "Who has this record open now, in which part they are, and who is changing it.",
  category: "data-display",
  keywords: ["who is viewing", "presence", "live collaboration", "someone is editing", "avatars"],
  imports: ["RecordViewers", "RecordViewersHere"],
  usage:
    '<RecordViewers\n  self="you"\n  viewers={[{ id: "ana", name: "Ana Silva", doing: "writing", part: "address" }]}\n>\n  <RecordViewersHere part="address" />\n</RecordViewers>',
  examples: ["record-viewers-basic", "record-viewers-by-part", "record-viewers-writing"],
  exampleTitles: {
    "record-viewers-basic": "Who is here",
    "record-viewers-by-part": "Beside each part",
    "record-viewers-writing": "Somebody begins to write",
  },
  notes: [
    {
      id: "what-the-app-does",
      title: "What your app does",
      text: "It has no connection of its own. Your app knows who has the record open and passes them as `viewers`, with `self` for the reader, who is never listed. They stay in the order in which they came, however your app sorts them. Nothing is drawn while nobody else is there; the button stays only while it has the focus or its list is open, and says that nobody is there.",
    },
    {
      id: "going-there",
      title: "Going to a part",
      text: "`onGoTo` only tells your app, which scrolls and may move the focus there. If it moves nothing, the focus goes back to the button.",
    },
    {
      id: "coming-and-going",
      title: "Coming and going",
      text: "Who comes back gets the old place again, and with `announce` a break of less than ten seconds in the writing is no new beginning. Somebody whose connection breaks still vanishes at once, as you say so. Wait some seconds before you take somebody out of `viewers`, or the only other person flickers.",
    },
  ],
  props: [
    { component: "RecordViewers", rows: ownProps, inherits: renderNote("div") },
    { component: "Viewer", rows: viewerRows },
    { component: "RecordViewersHere", rows: hereRows, inherits: renderNote("span") },
  ],
  variants: { axes: { size: ["sm", "md", "lg"] } },
  keyboard: [
    { keys: "Enter or Space", action: "Opens the list of who is here." },
    { keys: "Tab", action: "Moves through the Go to buttons in the list." },
    { keys: "Escape", action: "Closes the list." },
  ],
  accessibility:
    "One button that names who has the record open and who is writing. The list is a dialog with one entry for each person: name, reading, writing or away, part and time. When the person with the focus goes, the focus stays in the list. With announce, only somebody who begins to write in the reader's own part is said.",
} as const satisfies Item;
