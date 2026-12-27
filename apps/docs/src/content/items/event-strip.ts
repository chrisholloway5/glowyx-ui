import type { EventStripOwnProps, EventStripRow } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, chartRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps = {
  rows: { type: "readonly EventStripRow[]", description: "One row for each source." },
  from: {
    type: "string | number | Date",
    description:
      "Where the line begins. Default the first event. With from and to a line without events shows its empty rows.",
  },
  to: { type: "string | number | Date", description: "Where it ends. Default the last event." },
  alignOn: {
    type: "Record<string, string | number | Date>",
    description:
      "For each row the time of one shared event, which then stands at 0. from, to and markers are then milliseconds from it.",
  },
  markers: { type: "readonly { at, label }[]", description: "Moments marked across all rows." },
  rowHeight: { type: '"sm" | "md"', default: '"md"', description: "24 or 32px for each row." },
  value: {
    type: "string | null",
    description: "The picked row, by its id. With it or onValueChange rows can be picked.",
  },
  defaultValue: { type: "string | null", default: "null", description: "The first picked row." },
  onValueChange: {
    type: "(value: string | null) => void",
    description: "Called when a row is picked.",
  },
  timeZone: chartBaseRows.timeZone,
  labels: {
    type: "Partial<EventStripLabels>",
    default: "English",
    description:
      "The other words: what the slider says, the pick button and the notes. `shared` names what the rows are lined up on. `events` and `summary` get their count as a number and as it is written.",
  },
  label: chartRows.label,
  description: chartRows.description,
  showLabel: chartBaseRows.showLabel,
  summary: chartBaseRows.summary,
  locale: chartRows.locale,
  indexLabel: {
    type: "string",
    default: '"Time"',
    description: "Heading of the table's first column.",
  },
  emptyLabel: chartRows.emptyLabel,
  loading: chartBaseRows.loading,
  loadingLabel: chartBaseRows.loadingLabel,
} satisfies PropDocs<EventStripOwnProps>;

const rowProps = {
  id: { type: "string", description: "Tells the row apart from the others." },
  label: { type: "string", description: "The name of the source." },
  events: {
    type: "readonly (string | number | Date)[]",
    description: "When it happened, in any order.",
  },
  tone: { type: "string", description: "Any CSS colour. Default the chart colour of its place." },
} satisfies PropDocs<EventStripRow>;

export default {
  kind: "chart",
  id: "event-strip",
  title: "Event Strip",
  description: "Every single event as a thin stroke on a time line, a row for each source.",
  category: "charts",
  keywords: ["event timeline", "raster plot", "activity strip", "barcode chart", "log events"],
  imports: ["EventStrip"],
  usage:
    'export function Restarts() {\n  return (\n    <EventStrip\n      label="Restarts"\n      rows={[{ id: "web", label: "Web", events: ["2026-05-04T09:12Z", "2026-05-04T11:40Z"] }]}\n    />\n  );\n}',
  examples: ["event-strip-basic", "event-strip-sources", "event-strip-lined-up"],
  exampleTitles: {
    "event-strip-sources": "Thousands of events",
    "event-strip-lined-up": "Lined up on a shared event",
  },
  props: [
    { component: "EventStrip", rows: ownProps, inherits: renderNote("figure") },
    { component: "EventStrip rows", rows: rowProps },
  ],
  variants: {
    axes: { rowHeight: ["sm", "md"], state: ["default", "loading", "empty"] },
    except: [
      {
        when: { state: ["loading", "empty"], rowHeight: ["sm"] },
        why: "Without rows there is no height of a row.",
      },
    ],
  },
  notes: [
    {
      id: "strokes",
      title: "Thousands of events",
      text: "Events closer together than a stroke become one, taller and wider the more they are, so that a row stays one drawing however many there are. For things that last, use Timeline Chart.",
    },
    {
      id: "none",
      title: "No events isn't no data",
      text: 'Pass `from` and `to` and a row without events says "no events", also when all of them are empty. Leave a source out of `rows` that sent nothing you can trust. The groups that the cursor counts are cut at whole minutes, hours or days in `timeZone`, and never reach past the ends of the line.',
    },
    layoutNote(
      "An Event Strip is as wide as its place, and each row is 24 or 32px high. Long names are shortened beside the rows and stand whole in the table and the tooltip.",
      "Time runs from left to right in a right-to-left page too.",
    ),
    chartColoursNote,
  ],
  accessibility:
    'The strip is one tab stop. Up and Down go from row to row, Left and Right from one group of events to the next, and each is said: "Server 2, 14 events between 10:00 AM and 10:05 AM". A table for screen readers counts the events of every row by stretch of time, without the rows that nothing lines up.',
} as const satisfies Item;
