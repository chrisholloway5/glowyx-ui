import type { UptimeBarItem, UptimeBarOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, chartRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps = {
  items: { type: "readonly UptimeBarItem[]", description: "The days or checks, oldest first." },
  label: { type: "string", description: "Accessible name of the strip, such as the service." },
  statusLabels: {
    type: "Partial<Record<UptimeStatus, string>>",
    default: '"Up", "Degraded", "Down", "Maintenance", "No data"',
    description: "The words for the states.",
  },
  visible: {
    type: "{ sm, md, lg }",
    default: "{ sm: 30, md: 60, lg: 90 }",
    description: "How many of the newest bars show, under 28rem, under 42rem and above.",
  },
  startLabels: {
    type: "{ sm, md, lg }",
    default: '"30 days ago" and so on',
    description:
      "What stands under the oldest bar at each of those widths. Set it for bars that aren't days.",
  },
  endLabel: {
    type: "string",
    default: '"Today"',
    description: "What stands under the newest bar.",
  },
  uptimeText: {
    type: "string",
    description:
      "A share that you worked out, with the time that it is about: a narrow strip shows fewer days. The strip reckons none.",
  },
  variant: {
    type: '"soft" | "solid"',
    default: '"soft"',
    description: "How strong the colours are.",
  },
  value: {
    type: "string | null",
    description: "The picked bar, by its id. With it or onValueChange bars can be picked.",
  },
  defaultValue: { type: "string | null", default: "null", description: "The first picked bar." },
  onValueChange: {
    type: "(value: string | null) => void",
    description: "Called when a bar is picked.",
  },
  labels: {
    type: "Partial<UptimeBarLabels>",
    default: "English",
    description:
      "The other words: table headings, the pick button, the start and the summary. `start` and `summary` get the count as a number and as it is written.",
  },
  description: chartRows.description,
  showLabel: chartBaseRows.showLabel,
  summary: chartBaseRows.summary,
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The bars are 24, 32 or 48px high.",
  },
  format: {
    ...chartRows.format,
    description:
      "How a bar's value is written. Without it the value is minutes, written as hours and minutes.",
  },
  locale: chartRows.locale,
  indexLabel: {
    type: "string",
    default: '"Time"',
    description: "Heading of the table's first column.",
  },
  noValueLabel: { ...chartRows.noValueLabel, description: "The word for a bar without data." },
  emptyLabel: chartRows.emptyLabel,
  loading: chartBaseRows.loading,
  loadingLabel: chartBaseRows.loadingLabel,
} satisfies PropDocs<UptimeBarOwnProps>;

const itemProps = {
  id: { type: "string", description: "Tells the bar apart from the others." },
  label: { type: "string", description: "What it stands for, such as 14 December." },
  status: {
    type: '"up" | "degraded" | "down" | "maintenance" | "none"',
    description: 'How it went. "none" is a time that nobody measured.',
  },
  value: { type: "number | null", description: "How many minutes were not well." },
  note: { type: "string", description: "What happened." },
} satisfies PropDocs<UptimeBarItem>;

export default {
  kind: "chart",
  id: "uptime-bar",
  title: "Uptime Bar",
  description: "A thin strip of days or checks that shows when a service was up, slow or down.",
  category: "charts",
  keywords: ["status page", "uptime history", "availability", "health checks", "incidents"],
  imports: ["UptimeBar"],
  usage:
    'export function Uploads() {\n  return (\n    <UptimeBar\n      label="File uploads"\n      items={[\n        { id: "13", label: "13 December", status: "up" },\n        { id: "14", label: "14 December", status: "degraded", value: 130, note: "Slow uploads" },\n      ]}\n    />\n  );\n}',
  examples: ["uptime-bar-basic", "uptime-bar-page", "uptime-bar-hours"],
  exampleTitles: {
    "uptime-bar-page": "A status page",
    "uptime-bar-hours": "Checks of one day, to pick from",
  },
  props: [
    { component: "UptimeBar", rows: ownProps, inherits: renderNote("figure") },
    { component: "UptimeBar items", rows: itemProps },
  ],
  variants: {
    axes: {
      variant: ["soft", "solid"],
      size: ["sm", "md", "lg"],
      state: ["default", "loading", "empty"],
    },
    except: [
      {
        when: { state: ["loading", "empty"], variant: ["solid"] },
        why: "Without bars there are no colours.",
      },
      {
        when: { state: ["loading", "empty"], size: ["sm", "lg"] },
        why: "The box for no data is only as high as the strip would be.",
      },
    ],
  },
  notes: [
    {
      id: "shapes",
      title: "Shapes beside colours",
      text: "A full bar is up, a shorter one with a notch is degraded, one with a gap in the middle is down, a striped one is maintenance and a hollow one has no data. A status page says the words once beside its strips.",
    },
    {
      id: "share",
      title: "The share is yours",
      text: "What counts as downtime is your rule, so work out the share yourself and hand it over as `uptimeText`. Cut the number instead of rounding it: 99.996 % written with two digits is 100 %, and that isn't true.",
      code: 'const share = 1 - minutesDown / minutesMeasured;\n\n<UptimeBar\n  label="File uploads"\n  items={days}\n  uptimeText={`${Math.floor(share * 10000) / 100}% in 90 days`}\n/>',
    },
    {
      id: "days",
      title: "One bar for each day",
      text: 'The strip knows no dates: each item is one bar, all as wide. Send a day without a measurement as `"none"`, or the days before it move up. Cut the days in one time zone, your own or that of the service: a day on which the clocks change is then one bar like the others.',
    },
    layoutNote(
      "An Uptime Bar is as wide as its place and 24, 32 or 48px high. A narrow one shows the newest 30 bars, a middle one 60 and a wide one 90.",
      "In a right-to-left page the newest bar is at the left, and the arrow keys go with it.",
    ),
    chartColoursNote,
  ],
  accessibility:
    'Each strip is one tab stop. The arrow keys go from bar to bar and say "14 December: Degraded, 2 hours 10 minutes, slow uploads". Only bars that show can be reached. A table for screen readers has all of them.',
} as const satisfies Item;
