import type { SunburstChartOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const sunburstChartProps = {
  data: {
    type: "HierarchyNode",
    description:
      "The whole: { name, id?, value?, color?, children? }. Its children are the first ring, theirs the second. A node with children counts what they add up to, or its own value where that is larger, which leaves a gap at its end.",
  },
  levels: {
    type: "number",
    default: "3",
    description:
      "How many rings to show at a time. A thin edge outside the last one says that a slice holds more.",
  },
  sort: {
    type: '"value" | "none"',
    default: '"value"',
    description: "The largest slice first, or the order of the data.",
  },
  least: {
    type: "number",
    default: "1.5",
    description: "Neighbours of fewer degrees than this become one slice that says how many it is.",
  },
  drill: {
    type: "boolean",
    default: "true",
    description: "Whether a press on a slice opens it, with the way back above the chart.",
  },
  rootId: {
    type: "string | null",
    description:
      "The id of the open branch, when you hold it, and null for the top. A node without an id has the path of its names: /Home/Bills.",
  },
  defaultRootId: {
    type: "string | null",
    description: "The branch that is open to begin with.",
  },
  onRootIdChange: {
    type: "(rootId) => void",
    description: "Called when somebody opens a slice or goes up, with null for the top.",
  },
  value: {
    type: "string | null",
    description:
      "The id of the picked slice, when you hold it. With it, with defaultValue or with onValueChange, slices can be picked where drill is false.",
  },
  defaultValue: { type: "string | null", description: "The slice that is picked to begin with." },
  onValueChange: {
    type: "(value, node) => void",
    description:
      "Called with the id of the picked slice and its node, and with null for both when it is pressed again.",
  },
  labels: {
    type: '"auto" | "none"',
    default: '"auto"',
    description:
      "Names on the slices that have room for them, along the ring or outwards, or none at all.",
  },
  center: {
    type: '"active" | "total" | "none"',
    default: '"active"',
    description:
      "What stands in the middle: the slice one is on, or the picked one, and else the open branch; always the open branch; or nothing. With the last two a tooltip names the slice.",
  },
  legend: {
    type: "boolean",
    default: "false",
    description: "Whether the first ring of the whole is also named above the chart.",
  },
  valueLabel: {
    type: "string",
    default: '"Value"',
    description: "What is counted, in tooltip and table, such as Visits.",
  },
  shareLabel: { type: "string", default: '"Share"', description: "Header in the table." },
  text: {
    type: "Partial<SunburstChartText>",
    description:
      "The words the chart writes itself, for another language: path, wholePath, top, more, share, parts, openHint, open, selectHint, select, deselect, opened and summary, with places in braces such as {name}.",
  },
  label: chartBaseRows.label,
  description: chartBaseRows.description,
  showLabel: chartBaseRows.showLabel,
  summary: {
    type: "boolean",
    default: "true",
    description:
      "Without a description, tells screen readers the total, the number of parts and the largest one.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "At most 14, 22 or 32rem wide, and as high.",
  },
  format: chartBaseRows.format,
  locale: chartBaseRows.locale,
  indexLabel: {
    type: "string",
    default: '"Part"',
    description: "Header of the names in the table.",
  },
  noValueLabel: {
    type: "string",
    default: '"No data"',
    description: "Stands in the table for a part without a value, which has no slice.",
  },
  emptyLabel: chartBaseRows.emptyLabel,
  loading: chartBaseRows.loading,
  loadingLabel: chartBaseRows.loadingLabel,
  animate: {
    type: '"change" | "enter" | "none"',
    default: '"change"',
    description:
      'Whether slices glide to new values and an opened branch spreads over the circle. "enter" adds nothing here, and with "none" nothing moves.',
  },
} satisfies PropDocs<SunburstChartOwnProps>;

export default {
  kind: "chart",
  id: "sunburst-chart",
  title: "Sunburst Chart",
  description: "A tree as rings: the middle is the whole, and each ring outwards a level deeper.",
  category: "charts",
  keywords: ["hierarchy", "tree", "multi-level pie", "ring chart", "drill down", "part to whole"],
  size: {
    limit: 4_600,
    why: "The way back, a branch that spreads over the circle, names that are fitted to their slices, picking, and a middle or a tooltip that names the slice.",
  },
  imports: ["SunburstChart"],
  usage:
    'const budget = {\n  name: "Budget",\n  children: [\n    {\n      name: "People",\n      children: [\n        { name: "Team", value: 62 },\n        { name: "Freelancers", value: 14 },\n      ],\n    },\n    { name: "Tools", value: 11 },\n    { name: "Travel", value: 6 },\n  ],\n};\n\nexport function Budget() {\n  return <SunburstChart data={budget} label="Budget by part" />;\n}',
  examples: ["sunburst-chart-basic", "sunburst-chart-two-rings", "sunburst-chart-rows"],
  picture: { whole: true },
  exampleTitles: {
    "sunburst-chart-two-rings": "Two rings, with slices to pick",
    "sunburst-chart-rows": "From flat rows, deeper than the rings",
  },
  props: [{ component: "SunburstChart", rows: sunburstChartProps, inherits: renderNote("figure") }],
  variants: {
    axes: {
      labels: ["auto", "none"],
      center: ["active", "none"],
      size: ["sm", "md", "lg"],
      state: ["top", "opened", "selected"],
    },
  },
  notes: [
    {
      id: "when",
      title: "When rings are the right picture",
      text: "Rings show how a whole falls apart over two to four levels, and which branch has the most. Angles are hard to compare: where the exact order matters, a Drill-Down Bar Chart shows one level at a time as bars.",
    },
    {
      id: "flat-rows",
      title: "From flat rows",
      text: "Rows from a database, each with the id of the row above it, become a tree with `fromRows`.",
    },
    {
      id: "small-slices",
      title: "Small slices",
      text: "Slices next to each other that are thinner than `least` become one, and a press on it opens the branch around them, where they have more room. The table has all of them. With `least={0}` none are merged.",
    },
    {
      id: "links",
      title: "Links to a branch",
      text: "Hold `rootId` yourself and keep it in the address. Nodes with an `id` of their own keep their links when a name changes. While the data has no such branch, the nearest one around it that was there shows, or the top.",
    },
    {
      id: "own-colours",
      title: "Colours of parts",
      text: "The first ring takes the chart colours in order, and each ring outwards a lighter shade of the same one. A node with a `color` gives it to everything in it. In forced colours slices have an outline and no fill, and the one you are on is highlighted.",
    },
    layoutNote(
      "The chart is as high as wide, up to what `size` allows, and stands in the middle of its place. Names show where they have room in the slice, so a narrow chart has fewer of them. The width of a name is an estimate, on the safe side for the usual fonts. The line with the way back is there from the start, so nothing moves when a branch opens.",
      "In a right-to-left page the rings still go round clockwise, as a clock does.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    {
      keys: "Tab",
      action: "Moves to the buttons of the path, to the rings, and to the button below them.",
    },
    { keys: "Left or Right", action: "Go round the ring." },
    { keys: "Up or Down", action: "Go a ring outwards or inwards." },
    {
      keys: "Home or End",
      action: "Moves to the first or the last slice of the ring, and with Ctrl of the chart.",
    },
    { keys: "Enter or Space", action: "Opens the slice, or picks it where drill is false." },
    {
      keys: "Backspace",
      action: "Goes up a level, to the slice you came from, also from the path.",
    },
    { keys: "Escape", action: "Lets go of the slice: the middle names the open branch again." },
  ],
  accessibility:
    "The chart is a figure named by label, and described by description or by its total and its largest part. The slices are one stop in the Tab order, a slider that says each by the way to it with its value, its share of the whole and its number of parts, such as Home, Bills: 2,040, 7.4% of all, Parts: 3. A branch that opens is announced with its value and its parts. The way back is a list of buttons whose last step is marked as the current one. For screen readers a table follows with every part of the tree, up to 500. Touch users tap a slice to read it and once more to open it, or press the button below the chart.",
  motion:
    "An opened branch spreads over the circle in 250ms, and slices glide to new values in 200ms. The other slices fade over 150ms while one is pointed at. For people who prefer reduced motion all of it happens at once.",
} as const satisfies Item;
