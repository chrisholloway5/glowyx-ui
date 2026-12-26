import type { CohortChartOwnProps, CohortRow } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartColoursNote, chartRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const cohortChartProps = {
  data: {
    type: "readonly CohortRow[]",
    description: "One row for each cohort, the oldest or the newest first. The chart never sorts.",
  },
  show: {
    type: '"percent" | "count"',
    default: '"percent"',
    description: "Shares of each cohort's size, or the numbers as they are.",
  },
  periodLabel: {
    type: "string",
    default: '"Month"',
    description: "What a period is. It stands above the numbers, which begin at 0.",
  },
  average: {
    type: "boolean",
    default: "true",
    description:
      "A first row with the average of the cohorts that have finished each period. Shares weigh each cohort by its size; counts have a plain mean.",
  },
  averageLabel: { type: "string", default: '"Average"', description: "Names that row." },
  showSizes: {
    type: "boolean",
    default: "true",
    description: "A column with the size of each cohort.",
  },
  sizeLabel: { type: "string", default: '"Size"', description: "The header of that column." },
  partialLast: {
    type: "boolean",
    default: "false",
    description:
      "Says that the last number of each cohort is one of a period that still runs. It is dashed, and left out of the average. In a table that stops at the same period for many cohorts, only the newest of these is still running.",
  },
  partialLabel: {
    type: "string",
    default: '"Not finished yet"',
    description: "What the dashed cells are, in the legend and for screen readers.",
  },
  scale: {
    type: "ColorScaleOptions",
    default: "five equal steps, from 0 to 100% for shares",
    description:
      "How values turn into steps of colour: type, steps, method, thresholds, domain and midpoint. When all shares are low, pass a smaller domain, such as [0, 0.4].",
  },
  legend: {
    type: "boolean",
    default: "true",
    description: "Explains the colours below the table.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Rows of 28, 36 or 48px, and how wide a period gets at most.",
  },
  value: {
    type: "string | null",
    description:
      "The picked cohort, by its id or its label, when you hold it. Without onValueChange it is shown, and people can't change it.",
  },
  defaultValue: { type: "string | null", description: "The cohort that is picked to begin with." },
  onValueChange: {
    type: "(value) => void",
    description:
      "Called with the cohort that was picked, and with null when it is pressed again. With it the names are buttons.",
  },
  label: {
    type: "string",
    description: "Accessible name of the chart, and of its table.",
  },
  description: {
    ...chartRows.description,
    description: "What the chart shows, read after its name in place of the summary.",
  },
  showLabel: {
    type: "boolean",
    default: "false",
    description: "Writes label and description above the table.",
  },
  summary: {
    type: "boolean",
    default: "true",
    description:
      "Without a description, tells screen readers the average of the last period that has one.",
  },
  averageText: {
    type: "string",
    default: '"The average of {period} {number} is {value}."',
    description: "That sentence.",
  },
  percentFormat: {
    type: "Intl.NumberFormatOptions",
    default: "whole percentages",
    description: "How shares are written, such as { minimumFractionDigits: 1 }.",
  },
  format: {
    type: "Intl.NumberFormatOptions",
    description:
      'How counts are written, and sizes too without a sizeFormat, such as { style: "currency", currency: "USD" }.',
  },
  sizeFormat: {
    type: "Intl.NumberFormatOptions",
    default: "format",
    description: "How sizes are written, where the counts are money: {} for plain numbers.",
  },
  locale: chartRows.locale,
  indexLabel: {
    type: "string",
    default: '"Cohort"',
    description: "Header of the table's first column.",
  },
  noValueLabel: {
    type: "string",
    default: '"No data"',
    description: "Names a hatched cell in the legend, and is read in it.",
  },
  emptyLabel: chartRows.emptyLabel,
  loading: {
    type: "boolean",
    default: "false",
    description: "Whether the data is on its way: without any yet, a quiet placeholder stands in.",
  },
  loadingLabel: {
    type: "string",
    default: '"Loading"',
    description: "What a screen reader says for the placeholder.",
  },
} satisfies PropDocs<CohortChartOwnProps>;

const cohortRowProps = {
  label: { type: "string", description: "Names the cohort." },
  size: { type: "number", description: "How many began. Each share is one of these." },
  values: {
    type: "(number | null)[]",
    description:
      "How many were left in period 0, 1, 2 and so on, as counts and not as shares. Leave off what is still to come, or pass null.",
  },
  id: {
    type: "string",
    default: "label",
    description: "Tells two cohorts with the same label apart, and stands in value.",
  },
} satisfies PropDocs<CohortRow>;

export default {
  kind: "chart",
  id: "cohort-chart",
  title: "Cohort Chart",
  description: "How many of each month's new customers are still there later.",
  category: "charts",
  keywords: ["retention", "cohort analysis", "churn", "triangle chart", "customers", "heatmap"],
  imports: ["CohortChart"],
  usage:
    'export function Retention() {\n  const customers = [\n    { label: "April", size: 1447, values: [1447, 912, 767] },\n    { label: "May", size: 1098, values: [1098, 725] },\n    { label: "June", size: 1530, values: [1530] },\n  ];\n\n  return <CohortChart data={customers} label="Customers still active" sizeLabel="Joined" />;\n}',
  examples: [
    "cohort-chart-basic",
    "cohort-chart-weekly",
    "cohort-chart-revenue",
    "cohort-chart-curves",
  ],
  exampleTitles: {
    "cohort-chart-weekly": "Twelve weeks, to pick from",
    "cohort-chart-revenue": "Money, with a running quarter",
    "cohort-chart-curves": "The same as curves",
  },
  props: [
    { component: "CohortChart", rows: cohortChartProps, inherits: renderNote("figure") },
    { component: "CohortRow", rows: cohortRowProps },
  ],
  variants: {
    axes: {
      show: ["percent", "count"],
      average: ["with", "without"],
      showSizes: ["with", "without"],
      size: ["sm", "md", "lg"],
      state: ["default", "selected", "partial", "empty"],
    },
    except: [
      {
        when: { state: ["empty"], show: ["count"] },
        why: "Without data there is no table.",
      },
      {
        when: { state: ["empty"], average: ["without"] },
        why: "Without data there is no table.",
      },
      {
        when: { state: ["empty"], showSizes: ["without"] },
        why: "Without data there is no table.",
      },
    ],
  },
  notes: [
    {
      id: "empty-cells",
      title: "Three kinds of empty",
      text: "What a cohort hasn't reached yet stays blank: leave it off the end of `values`. A `null` with a number after it is missing, and hatched. A cohort of size 0 has no shares, so its cells have a dash. More people than began, because some came back, read over 100% and take the strongest step.",
    },
    {
      id: "average",
      title: "The average",
      text: "The average share is all people who are left over all who began, among the cohorts that have finished the period. A plain mean of the percentages would let a cohort of ten people weigh as much as one of ten thousand. With `partialLast` the running period is left out, or each cohort would seem to collapse at its end.",
    },
    {
      id: "curves",
      title: "As curves",
      text: "`cohortSeries(data, { newest: 3 })` gives `data`, `index` and `series` for a Line Chart: the average and the newest cohorts, one line each. It takes `show`, `partialLast` and `averageLabel` as well, and works in a server component.",
      code: '<LineChart {...cohortSeries(customers)} label="Retention" format={{ style: "percent" }} />',
    },
    layoutNote(
      "The table is as wide as its place, until a period has 4, 5 or 6.5rem with `size`. Where the periods don't fit, it scrolls sideways inside itself, from period 0 on, and names and sizes stay in view.",
      "In a right-to-left page the table runs from the right, as every table does.",
    ),
    chartColoursNote,
  ],
  accessibility:
    "The chart is a figure named by label, and in it is a real table that everybody sees, with headers for cohorts and periods, so screen readers move in it by their own table keys. Every cell has its number as text with a contrast of 4.5:1 or more on its colour, and a running or missing one says so. Where the table scrolls, its box joins the Tab order and has the chart's name. Names that can be picked are buttons, at least 24px high, that say whether they are pressed.",
  keyboard: [
    {
      keys: "Tab",
      action: "Moves to the table where it scrolls, and through names that can be picked.",
    },
    { keys: "Arrow Left or Arrow Right", action: "Scrolls the table while its box has the focus." },
    { keys: "Enter or Space", action: "Picks the cohort, or lets go of it." },
  ],
  motion: "Nothing moves. Colours change at once with the data.",
  variables: [
    {
      name: "--glowyx-cohort-chart-height",
      default: "2.25rem",
      description: "The least height of a cell.",
      part: "cohort-chart-cell",
    },
    {
      name: "--glowyx-cohort-chart-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.3)",
      description: "The corner of a cell.",
      part: ["table-container", "cohort-chart-cell"],
    },
  ],
} as const satisfies Item;
