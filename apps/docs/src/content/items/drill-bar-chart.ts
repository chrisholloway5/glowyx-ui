import type { DrillBarChartOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartAccessibility, chartBaseRows, chartFrameMotion } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const {
  legend: _legend,
  legendPlacement: _legendPlacement,
  hiddenSeries: _hiddenSeries,
  defaultHiddenSeries: _defaultHiddenSeries,
  onHiddenSeriesChange: _onHiddenSeriesChange,
  range: _range,
  defaultRange: _defaultRange,
  onRangeChange: _onRangeChange,
  value: _value,
  defaultValue: _defaultValue,
  onValueChange: _onValueChange,
  idKey: _idKey,
  annotations: _annotations,
  timeZone: _timeZone,
  group: _group,
  rowWidth: _rowWidth,
  showLabel: _showLabel,
  ...baseRows
} = chartBaseRows;

const drillBarChartProps = {
  data: {
    type: "HierarchyNode",
    description:
      "The root of the tree: a name and children, each with a value or with children of its own. Its children are the first bars.",
  },
  rootId: {
    type: "string | null",
    description:
      "The id of the open branch, when you hold it, and null for the top. Without an id of its own a node has its path of names: /Europe/France.",
  },
  defaultRootId: { type: "string | null", description: "The branch that is open to begin with." },
  onRootIdChange: {
    type: "(rootId) => void",
    description: "Called when somebody opens a bar or goes up, with null for the top.",
  },
  onOpen: {
    type: "(node) => void",
    description:
      "Called with the node whose bar was opened. For the bar of the smallest ones it is the branch they belong to.",
  },
  loadChildren: {
    type: "(id, node) => Promise<HierarchyNode[]>",
    description:
      "Fetches the children of a branch when it is first opened. They are kept for as long as the chart is on the page.",
  },
  hasChildren: {
    type: "(node) => boolean",
    description:
      "Says of a node without children whether loadChildren has some for it. Without it, all of them open.",
  },
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: "Rows for long names, or columns, such as for periods.",
  },
  sort: {
    type: '"value" | "none"',
    default: '"value"',
    description: "The largest bar first, or the order of the data, which periods need.",
  },
  labels: {
    type: '"none" | "outside" | "inside" | "auto"',
    default: '"auto"',
    description:
      "The values at the bars: beyond their ends, in them where they fit, or in them where they fit and else beyond. Rows without them have an axis instead.",
  },
  maxBars: {
    type: "number",
    default: '12, or all with sort="none"',
    description: "Most bars at a time. The smallest go into one more, which opens to show them.",
  },
  otherLabel: {
    type: "string",
    default: '"Other"',
    description: "Names the bar of the smallest ones.",
  },
  color: {
    type: "string",
    default: "the first chart colour",
    description:
      "Any CSS colour. A branch whose node has a color shows its bars, and those further down, in that one.",
  },
  valueLabel: {
    type: "string",
    default: '"Value"',
    description: "Names the values in the tooltip and the table.",
  },
  openLabel: {
    type: "string",
    default: '"Open {name}"',
    description: "The button below the chart, for the bar one is on or was on last.",
  },
  errorLabel: {
    type: "string",
    default: '"Couldn\'t load {name}"',
    description: "Stands in the chart's place when loadChildren has failed.",
  },
  retryLabel: {
    type: "string",
    default: '"Try again"',
    description: "The button that asks for the branch once more.",
  },
  ...baseRows,
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "Columns are 13, 19 or 27rem high with the path and the button. Rows are 1.5, 2.25 or 3rem each, and the chart is as high as the level with most of them needs. A height in className wins.",
  },
  summary: {
    type: "boolean",
    default: "true",
    description:
      "Without a description, tells screen readers which branch is open, its sum, its number of bars and the largest.",
  },
  text: {
    type: "Partial<DrillBarChartText>",
    description:
      'The words the chart writes itself, for another language: "can be opened", "Point at a bar to open it", the name of the path and of a top without one, the summary, and what is said when a branch opens.',
  },
} satisfies PropDocs<DrillBarChartOwnProps>;

export default {
  kind: "chart",
  id: "drill-bar-chart",
  title: "Drill-Down Bar Chart",
  description: "Bars that open into the parts they are made of, with a way back to the top.",
  category: "charts",
  size: {
    limit: 5_200,
    why: "The way back, branches that are fetched when they open, trying again, the bar of the smallest ones and one height for all levels are its own.",
  },
  keywords: ["drilldown", "drill down", "hierarchy", "tree", "breakdown", "breadcrumbs", "lazy"],
  imports: ["DrillBarChart"],
  usage:
    'export function Sales() {\n  const sales = {\n    name: "World",\n    children: [\n      { name: "Asia", value: 1400 },\n      {\n        name: "Europe",\n        children: [\n          { name: "France", value: 2000 },\n          { name: "Spain", value: 600 },\n        ],\n      },\n    ],\n  };\n\n  return <DrillBarChart data={sales} label="Sales by country" />;\n}',
  examples: [
    "drill-bar-chart-basic",
    "drill-bar-chart-upright",
    "drill-bar-chart-others",
    "drill-bar-chart-loading",
    "drill-bar-chart-controlled",
  ],
  props: [{ component: "DrillBarChart", rows: drillBarChartProps, inherits: renderNote("figure") }],
  variants: {
    axes: {
      orientation: ["horizontal", "vertical"],
      labels: ["none", "outside", "inside"],
      size: ["sm", "md", "lg"],
      state: ["top", "opened", "loading"],
    },
    except: [
      {
        when: { labels: ["outside", "inside"], state: ["loading"] },
        why: "A branch that is on its way has no bars yet.",
      },
    ],
  },
  notes: [
    {
      id: "values",
      title: "Values of branches",
      text: "A branch is the sum of its children. When its own `value` is larger, that one counts, as in the other charts of trees. Values below zero are losses: their bars go the other way, and a level with one shows no shares.",
    },
    {
      id: "loading",
      title: "Fetching branches",
      text: "Give a branch its `value` and leave out its `children`, and `loadChildren` is asked for them when somebody opens it. One whose value isn't known yet has a name without a bar until then. The path stays, so one can go back while it waits. An answer that comes after that is kept for the next time. When the promise fails, the chart says so and offers to try again. To forget what was fetched, give the chart another `key`.",
    },
    {
      id: "links",
      title: "Links to a branch",
      text: "Hold `rootId` yourself and keep it in the address. Nodes with an `id` of their own keep their links when a name changes. While the data has no such branch, the top shows.",
    },
    {
      id: "flat-rows",
      title: "From flat rows",
      text: "Rows from a database, each with the id of the row above it, become a tree with `fromRows`.",
    },
    layoutNote(
      "A Drill-Down Bar Chart keeps one height on every level, so that the page below doesn't jump: that of the level with most rows, or with columns 19rem, and 13 or 27rem with `size`. A fetched level with more rows than all before it makes the chart higher. The `className` and `style` go to the box around the path and the chart, and everything else to the figure.",
      "The plot doesn't mirror in a right-to-left page, so bars and arrow keys follow the screen, while the path, the tooltip and the table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    {
      keys: "Tab",
      action: "Moves to the buttons of the path, to the plot, and to the button below it.",
    },
    {
      keys: "Arrow keys",
      action: "Move to the previous or the next bar.",
    },
    { keys: "Home or End", action: "Moves to the first or the last bar." },
    { keys: "Enter or Space", action: "Opens the bar, and moves to the first one in it." },
    {
      keys: "Backspace",
      action:
        "Goes up to the level around it, to the bar one came from, also from the path. At the top it does nothing.",
    },
    { keys: "Escape", action: "Hides the tooltip." },
  ],
  accessibility: `${chartAccessibility} The slider also says which bars can be opened, and a press on one is announced with the name of the branch, its sum and its number of bars. While a branch is fetched the focus waits in its place, and goes on to the first bar. The button below the chart opens a bar where a slider can't be pressed, as with a screen reader on a phone.`,
  motion: chartFrameMotion,
} as const satisfies Item;
