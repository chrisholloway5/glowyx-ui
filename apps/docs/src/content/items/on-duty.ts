import type { OnDutyLabels, OnDutyOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows0: PropDocs<OnDutyOwnProps> = {
  duty: {
    type: "Duty",
    description:
      "The rota: its label, who is on now (or null), until when, and who comes next. Required.",
  },
  onStandIn: {
    type: "() => unknown",
    description: "Shows a button to take over. It asks first; a promise keeps the question open.",
  },
  self: { type: "string", description: "Your own id, to say when it is you." },
  variant: { type: '"row" | "card"', default: '"card"', description: "A card, or one row." },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "The space and the letters." },
  updatedAt: { type: "string | number | Date", description: "When the data were last fetched." },
  staleAfter: {
    type: "number",
    default: "120000",
    description: "After how many milliseconds without news it says so.",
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
    type: "string | number | Date",
    description: "The time on the server, for its HTML. After that the reader’s clock counts.",
  },
  labels: {
    type: "Partial<OnDutyLabels>",
    description: "Its words, for another language. See the table below.",
  },
};

const rows1: PropDocs<OnDutyLabels> = {
  onDuty: {
    type: "(name, until, next) => string",
    default: "On duty: Ana, until 22:00, then Ben",
    description: "The sentence.",
  },
  you: {
    type: "(until, next) => string",
    default: "You are on duty",
    description: "When it is you.",
  },
  nobody: {
    type: "(until) => string",
    default: "Nobody until 22:00",
    description: "When nobody is.",
  },
  next: {
    type: "(name, from) => string",
    default: "Ben, Ben from 23:00, nobody",
    description: "Who follows in that sentence: null for nobody, with a time only after a gap.",
  },
  youDue: {
    type: "(since) => string",
    default: "You should be on duty since 22:00",
    description: "After the change, when the next one is the reader.",
  },
  was: {
    type: "(name, until) => string",
    default: "Ana Silva was on duty until 22:00",
    description: "After the end, when nobody is known to follow.",
  },
  due: {
    type: "(name, since) => string",
    default: "Ben should be on duty since 22:00",
    description: "After a change nobody has confirmed.",
  },
  soon: {
    type: "(minutes) => string",
    default: "Changes in 20 min",
    description: "Within the hour before a change.",
  },
  standsInFor: {
    type: "(name) => string",
    default: "Stands in for Ben",
    description: "Under a stand-in.",
  },
  both: {
    type: "(there, here) => string",
    default: "22:00 (16:00 your time)",
    description: "A time in two zones.",
  },
  call: { type: "(name) => string", default: "Call Ana", description: "The telephone link." },
  write: { type: "(name) => string", default: "Write to Ana", description: "The other link." },
  standIn: { type: "(name) => string", default: "Stand in for Ana", description: "The button." },
  standInTitle: {
    type: "(name) => string",
    default: "Stand in for Ana?",
    description: "The question.",
  },
  stale: {
    type: "(minutes) => string",
    default: "No news for 4 min",
    description: "When the data are old.",
  },
};

export default {
  kind: "component",
  id: "on-duty",
  title: "On Duty",
  description: "Who is on duty now, until when, who comes next, and how to reach them.",
  category: "data-display",
  keywords: ["on call", "duty officer", "rota", "who is on shift", "stand in", "handover"],
  imports: ["OnDuty"],
  usage:
    'export function Desk() {\n  return (\n    <OnDuty duty={{ label: "Night desk", now: { id: "1", name: "Ana Silva", phone: "+351 21 000 0000" } }} />\n  );\n}',
  examples: ["on-duty-basic", "on-duty-nobody", "on-duty-stand-in"],
  exampleTitles: {
    "on-duty-basic": "Now and next",
    "on-duty-nobody": "Nobody on duty",
    "on-duty-stand-in": "Standing in",
  },
  notes: [
    {
      id: "times",
      title: "Changes of shift",
      text: "When the time of a change has passed, it says that the next person should be on duty. It does not say that they are: send the new data for that. The links then call the next person. Between an end and a later beginning it says until when nobody is on duty, and without a next person that the last one was.",
    },
  ],
  props: [
    { component: "OnDuty", rows: rows0, inherits: renderNote("div") },
    { component: "labels", rows: rows1 },
  ],
  variants: { axes: { size: ["sm", "md", "lg"], variant: ["card", "row"] } },
  accessibility:
    "One sentence says who is on duty and until when; the links and the button carry the name of the person.",
} as const satisfies Item;
