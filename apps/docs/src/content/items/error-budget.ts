import type { ErrorBudgetChartOwnProps, ErrorBudgetPoint } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, chartRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps = {
  target: { type: "number", description: "The share that has to be good, such as 0.999." },
  window: { type: "{ from, to }", description: "The time the promise is about." },
  points: {
    type: "readonly ErrorBudgetPoint[]",
    description: "What went wrong, in minutes or requests, since the point before.",
  },
  unit: { type: '"minutes" | "requests"', default: '"minutes"', description: "What is counted." },
  burn: {
    type: "readonly { over, warnAt }[]",
    default: "1 h at 14.4, 6 h at 6",
    description:
      "Stretches before now, in hours, and how many times the even pace is too fast in them.",
  },
  now: {
    type: "string | number | Date",
    default: "the last point",
    description: "Up to when to reckon.",
  },
  timeZone: chartBaseRows.timeZone,
  labels: {
    type: "Partial<ErrorBudgetLabels>",
    default: "English",
    description: "The other words: the sentence, the lines' names and the warnings.",
  },
  label: chartRows.label,
  description: chartRows.description,
  showLabel: chartBaseRows.showLabel,
  summary: {
    type: "boolean",
    default: "false",
    description: "The sentence above says it already.",
  },
  size: chartBaseRows.size,
  locale: chartRows.locale,
  indexLabel: {
    type: "string",
    default: '"Time"',
    description: "Heading of the table's first column.",
  },
  noValueLabel: chartRows.noValueLabel,
  emptyLabel: chartRows.emptyLabel,
  loading: chartBaseRows.loading,
  loadingLabel: chartBaseRows.loadingLabel,
} satisfies PropDocs<ErrorBudgetChartOwnProps>;

const pointProps = {
  at: { type: "string | number | Date", description: "When it was counted." },
  bad: { type: "number", description: "Bad minutes or failed requests since the point before." },
  total: { type: "number", description: "All minutes or requests since the point before." },
} satisfies PropDocs<ErrorBudgetPoint>;

export default {
  kind: "chart",
  id: "error-budget",
  title: "Error Budget",
  description: "How much failure a month allows, how much is used, and when it will be gone.",
  category: "charts",
  keywords: ["slo", "service level", "burn rate", "reliability", "downtime allowance"],
  imports: ["ErrorBudget", "errorBudget"],
  usage:
    'export function Website() {\n  return (\n    <ErrorBudget\n      label="Website, May"\n      target={0.999}\n      window={{ from: "2026-05-01", to: "2026-05-31" }}\n      points={[{ at: "2026-05-12", bad: 29, total: 15840 }]}\n    />\n  );\n}',
  examples: ["error-budget-basic", "error-budget-burning", "error-budget-used-up"],
  exampleTitles: {
    "error-budget-burning": "Requests, burning fast",
    "error-budget-used-up": "Used up",
  },
  props: [
    { component: "ErrorBudget", rows: ownProps, inherits: renderNote("figure") },
    { component: "ErrorBudget points", rows: pointProps },
  ],
  variants: {
    axes: { size: ["sm", "md", "lg"], state: ["calm", "over", "loading", "empty"] },
    except: [
      {
        when: { state: ["loading", "empty"], size: ["sm", "lg"] },
        why: "One size shows the empty box.",
      },
    ],
  },
  notes: [
    {
      id: "counting",
      title: "You measure, it reckons",
      text: "The chart measures nothing: hand it what went wrong since the point before. Minutes are allowed out of the whole window. Requests are allowed out of as many as the window will bring at the pace so far. `errorBudget` gives the same figures to your own code.",
    },
    layoutNote(
      "An Error Budget is as wide as its place, with the sentence and a bar above the plot.",
      "In a right-to-left page the words follow the page, and time still runs from left to right.",
    ),
    chartColoursNote,
  ],
  accessibility:
    "The sentence says how much is used and when it will be gone, and the bar is a meter that says the same. The line is one tab stop that walks the points, and a table for screen readers has them all. A fast burn is said in words, not by colour alone.",
} as const satisfies Item;
