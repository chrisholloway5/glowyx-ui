import type {
  CalendarHeatmapCategory,
  CalendarHeatmapDay,
  CalendarHeatmapOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { heatmapColoursNote, heatmapRows } from "../shared/heatmaps.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const calendarHeatmapProps = {
  data: {
    type: "{ date, value }[]",
    description:
      "The days, in any order. Two rows for one day are added up. A date is a text such as 2026-03-29; one with a time is passed over.",
  },
  from: {
    type: "string",
    default: "the first day of data",
    description: "The first day to draw, such as 2026-01-01.",
  },
  to: {
    type: "string",
    default: "the last day of data",
    description: "The last day to draw. A range of more than ten years keeps its last ten.",
  },
  view: {
    type: '"weeks" | "months"',
    default: '"weeks"',
    description:
      "One picture whose columns are weeks, or a small calendar for each month whose rows are weeks.",
  },
  weekStartsOn: {
    type: "0 | 1 | 2 | 3 | 4 | 5 | 6",
    default: "the locale's",
    description: "The first day of a week, from 0 for Sunday to 6 for Saturday.",
  },
  scale: heatmapRows.scale,
  categories: {
    type: "CalendarHeatmapCategory[]",
    description:
      "What a day can be, such as done or missed. The rows of data then have a category, the key of one, in place of a value.",
  },
  valueLabel: heatmapRows.valueLabel,
  showDays: {
    type: '"some" | "all" | "none"',
    default: '"some", in months "all"',
    description: "Which days of the week are named: Monday, Wednesday and Friday, all, or none.",
  },
  today: { type: "string", description: "A day to mark as today, such as 2026-12-24." },
  showTotal: {
    type: "boolean",
    default: "false",
    description: "Writes the sum of all days above the chart, in the words of valueLabel.",
  },
  legend: heatmapRows.legend,
  legendWords: {
    type: "[string, string]",
    default: '["Less", "More"]',
    description: "What stands at the two ends of the steps.",
  },
  rangeLabel: heatmapRows.rangeLabel,
  table: {
    type: '"months" | "days"',
    default: '"months"',
    description:
      "What a row of the table for screen readers is: a month with its sum and its best day, or a day.",
  },
  value: {
    type: "string | null",
    description:
      "The picked day, such as 2026-03-29, when you hold it. With it, with defaultValue or with onValueChange, days can be picked.",
  },
  defaultValue: { type: "string | null", description: "The day that is picked to begin with." },
  onValueChange: {
    type: "(value) => void",
    description: "Called with the day that was picked, and with null when it is pressed again.",
  },
  nothingLabel: {
    type: "string",
    default: '"Nothing"',
    description: "Stands for a day that data has no row for.",
  },
  todayLabel: { type: "string", default: '"Today"', description: "What is said of today." },
  totalLabel: {
    type: "string",
    default: '"Total"',
    description: "Header of the sums in the table.",
  },
  highestLabel: {
    type: "string",
    default: '"Highest day"',
    description: "Header of the best days in the table.",
  },
  extremesLabel: {
    type: "string",
    default: '"Total: {total}. Highest: {highest} on {highestAt}."',
    description:
      "The summary for screen readers, with places for {total}, {highest} and {highestAt}.",
  },
  actionText: {
    type: "(day, picked) => string",
    default: '"Select {day}", "Deselect {day}"',
    description: "The button below a chart whose days can be picked.",
  },
  hintLabel: {
    type: "string",
    default: '"Point at a day to select it"',
    description: "What stands there before a day was pointed at.",
  },
  label: chartBaseRows.label,
  description: chartBaseRows.description,
  showLabel: chartBaseRows.showLabel,
  summary: {
    type: "boolean",
    default: "true",
    description:
      "Without a description, tells screen readers the sum and the best day, or how many days there are of each category.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Days of 10, 12 or 16 pixels in weeks, and of 12, 14 or 20 in months.",
  },
  format: chartBaseRows.format,
  locale: {
    ...chartBaseRows.locale,
    description:
      "The language of dates and numbers, and the first day of the week. Without it both are those of US English until the page hydrates, then the visitor's. Pass it, or weekStartsOn, for weeks that stay in place from the first paint.",
  },
  indexLabel: {
    type: "string",
    default: '"Month" or "Day"',
    description: "Header of the table's first column.",
  },
  noValueLabel: chartBaseRows.noValueLabel,
  emptyLabel: chartBaseRows.emptyLabel,
  loading: chartBaseRows.loading,
  loadingLabel: chartBaseRows.loadingLabel,
} satisfies PropDocs<CalendarHeatmapOwnProps>;

export default {
  kind: "chart",
  id: "calendar-heatmap",
  title: "Calendar Heatmap",
  description: "One shade for each day over weeks and months, for habits and activity.",
  category: "charts",
  keywords: [
    "activity calendar",
    "contribution graph",
    "habit tracker",
    "streak",
    "year in days",
    "attendance",
  ],
  imports: ["CalendarHeatmap"],
  usage:
    'export function Training() {\n  const sessions = [\n    { date: "2026-03-02", value: 40 },\n    { date: "2026-03-05", value: 25 },\n    { date: "2026-03-29", value: 60 },\n  ];\n\n  return (\n    <CalendarHeatmap\n      data={sessions}\n      from="2026-01-01"\n      to="2026-06-30"\n      valueLabel="{value} minutes"\n      label="Training"\n    />\n  );\n}',
  examples: [
    "calendar-heatmap-basic",
    "calendar-heatmap-quarter",
    "calendar-heatmap-months",
    "calendar-heatmap-selectable",
    "calendar-heatmap-kinds",
  ],
  props: [
    { component: "CalendarHeatmap", rows: calendarHeatmapProps, inherits: renderNote("figure") },
    {
      component: "CalendarHeatmap data",
      rows: {
        date: { type: "string", description: "The day, such as 2026-03-29." },
        value: {
          type: "number | null",
          description: "Its value. null is one that is missing, which isn't 0.",
        },
        category: {
          type: "string | null",
          description: "The key of its category, in a chart with categories.",
        },
      } satisfies PropDocs<CalendarHeatmapDay>,
    },
    {
      component: "CalendarHeatmap categories",
      rows: {
        key: { type: "string", description: "What stands in the data." },
        label: { type: "string", description: "Its name in the key, the tooltip and the table." },
        color: {
          type: "string",
          default: "the chart colours, in order",
          description: "Any CSS colour. Each category has a pattern of its own, too.",
        },
      } satisfies PropDocs<CalendarHeatmapCategory>,
    },
  ],
  variants: {
    axes: {
      view: ["weeks", "months"],
      range: ["quarter", "half-year"],
      steps: [3, 5, 7],
      size: ["sm", "md", "lg"],
    },
  },
  notes: [
    {
      id: "days",
      title: "Days, not moments",
      text: "A date here is a day of the calendar and never becomes a moment in somebody's time zone, so a Sunday stays a Sunday for every visitor. If your data has moments, such as `2026-03-29T23:30:00Z`, decide first whose day counts, and write that one as text.",
    },
    {
      id: "nothing-zero-and-missing",
      title: "Nothing, zero and missing",
      text: "A day without a row is a plain grey cell and says `nothingLabel`. A value of 0 has the lowest step of the colours. A value of `null` is hatched and says `noValueLabel`: something should have been measured, and wasn't. Days outside `from` and `to` have no cell.",
    },
    heatmapColoursNote,
    layoutNote(
      "Days have a fixed size, so a chart is as wide as its weeks need. A year has 53 or 54 of them. Where they don't fit, the chart scrolls sideways inside itself and begins with the newest weeks. Months wrap into as many rows as they need. In a range of more than a year, January is written as its year.",
      "In a right-to-left page the weeks run from the right, and the arrow keys follow them.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    {
      keys: "Tab",
      action: "Moves to the plot, at the latest or the picked day, or at the one you left.",
    },
    {
      keys: "Arrow keys",
      action:
        "Move as the days lie. In weeks, Left and Right go by a week and Up and Down by a day; in months it is the other way round.",
    },
    {
      keys: "Page Up or Page Down",
      action: "Moves to the last or the next day that has something.",
    },
    {
      keys: "Home or End",
      action: "Moves to the first or the last week, or to the first or the last day of the month.",
    },
    { keys: "Ctrl + Home or Ctrl + End", action: "Moves to the first or the last day of all." },
    { keys: "Enter or Space", action: "Picks the day, in a chart whose days can be picked." },
    { keys: "Escape", action: "Hides the tooltip." },
  ],
  accessibility:
    'The chart is a figure named by label, and described by description or by a sentence with the sum and the best day. The days are one stop in the Tab order, a slider that says each day in full, such as Thursday, 24 December 2026: 3 commits. A table for screen readers lists the months with their sums and best days, since 365 rows help nobody; table="days" lists the days. Touch users tap a day; where days can be picked, a second tap or the button below picks it. Categories differ by pattern as well as by colour. In forced colours a square grows in each cell with its step.',
  motion:
    "Nothing moves by itself. The tooltip and the outline follow the pointer and the keys at once.",
  variables: [
    {
      name: "--glowyx-calendar-heatmap-cell-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.3)",
      description: "The corner of a day.",
      part: [
        "calendar-heatmap-day",
        "calendar-heatmap-today",
        "calendar-heatmap-picked",
        "calendar-heatmap-swatch",
      ],
    },
  ],
} as const satisfies Item;
