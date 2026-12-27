import type { RadarChartOwnProps, RadarChartSeries } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, chartSeriesRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const radarChartProps = {
  data: {
    type: "readonly T[]",
    description:
      "One row for each quality, clockwise from the top. With one or two rows the chart draws bars from the middle.",
  },
  index: { type: "LabelKey<T>", description: "The text or number field that names the qualities." },
  series: {
    type: "RadarChartSeries[]",
    description:
      "The number fields to draw, an outline each. One to three can be told apart; more are drawn, and hard to read.",
  },
  min: {
    type: "number",
    default: "0",
    description:
      "The value in the middle. Lower ones stay there. By default it is a round number below zero where a value is negative.",
  },
  max: {
    type: "number",
    default: "the next round number",
    description:
      "The value at the rim. A larger one stops there with a small tick outwards, and keeps its true number in the tooltip and the table.",
  },
  maxKey: {
    type: "NumericKey<T>",
    description:
      "The field with each quality's own maximum, where they have different units. Every spoke then runs from zero to its own, the rings show percent, and min and max don't count.",
  },
  grid: {
    type: '"polygon" | "circle"',
    default: '"polygon"',
    description: "Rings with a corner at each spoke, or round ones.",
  },
  curve: {
    type: '"linear" | "smooth"',
    default: '"linear"',
    description:
      "Straight lines from spoke to spoke, or a curve that is never further out than the values it joins.",
  },
  points: {
    type: "boolean",
    default: "true",
    description: "Whether each value has a dot. One between two gaps always has.",
  },
  rings: {
    type: "number",
    default: "4",
    description:
      "About how many rings. They lie at round numbers, so there may be one more or less.",
  },
  ringLabels: {
    type: "boolean",
    default: "true",
    description: "Writes the numbers on the rings, beside the first spoke.",
  },
  legend: {
    type: "boolean",
    default: "more than one series",
    description: "Shows the series' names above the plot.",
  },
  maxLabel: {
    type: "string",
    default: '"Maximum"',
    description: "With maxKey, header of the column of maxima in the table for screen readers.",
  },
  text: {
    type: "Partial<ChartSummaryText>",
    description:
      "The sentences of the summary for screen readers, for another language: change, same, one, none, missing and more.",
  },
  label: chartBaseRows.label,
  description: chartBaseRows.description,
  showLabel: chartBaseRows.showLabel,
  summary: {
    type: "boolean",
    default: "true",
    description:
      "Without a description, tells screen readers in a sentence where each series is highest and lowest.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "At most 20, 24 or 32rem wide, with the names.",
  },
  format: chartBaseRows.format,
  locale: chartBaseRows.locale,
  indexLabel: chartBaseRows.indexLabel,
  noValueLabel: chartBaseRows.noValueLabel,
  emptyLabel: chartBaseRows.emptyLabel,
  loading: chartBaseRows.loading,
  loadingLabel: chartBaseRows.loadingLabel,
  animate: {
    type: '"change" | "enter" | "none"',
    default: '"change"',
    description:
      "Values glide to new ones; with enter the outlines also grow from the middle once, when the chart is first seen.",
  },
} satisfies PropDocs<RadarChartOwnProps>;

const radarChartSeriesProps = {
  ...chartSeriesRows,
  area: {
    type: "boolean",
    default: "true",
    description: "Tints what the outline encloses.",
  },
} satisfies PropDocs<RadarChartSeries>;

export default {
  kind: "chart",
  id: "radar-chart",
  title: "Radar Chart",
  description: "Compares one to three profiles over the same five to eight qualities.",
  category: "charts",
  keywords: ["spider chart", "web chart", "star plot", "polar", "skills", "profile", "scores"],
  imports: ["RadarChart"],
  usage:
    'export function Skills() {\n  const skills = [\n    { skill: "Research", level: 4 },\n    { skill: "Design", level: 5 },\n    { skill: "Writing", level: 3 },\n    { skill: "Prototyping", level: 4 },\n    { skill: "Code", level: 2 },\n  ];\n\n  return (\n    <RadarChart\n      data={skills}\n      index="skill"\n      series={[{ key: "level", label: "Level" }]}\n      max={5}\n      label="Skills from 1 to 5"\n    />\n  );\n}',
  examples: [
    "radar-chart-basic",
    "radar-chart-comparison",
    "radar-chart-own-scales",
    "radar-chart-gaps",
  ],
  props: [
    { component: "RadarChart", rows: radarChartProps, inherits: renderNote("figure") },
    { component: "RadarChart series", rows: radarChartSeriesProps },
  ],
  variants: {
    axes: {
      grid: ["polygon", "circle"],
      curve: ["linear", "smooth"],
      fill: ["area", "line"],
      size: ["sm", "md", "lg"],
      state: ["default", "empty"],
    },
    except: [
      {
        when: { state: ["empty"], size: ["sm", "lg"] },
        why: "Without data there is only the text that says so, at one size.",
      },
      { when: { state: ["empty"], grid: ["circle"] }, why: "Without data there is no grid." },
      { when: { state: ["empty"], curve: ["smooth"] }, why: "Without data there is no outline." },
      { when: { state: ["empty"], fill: ["line"] }, why: "Without data there is no outline." },
    ],
  },
  notes: [
    {
      id: "what-it-can-show",
      title: "What a radar can show",
      text: "A radar shows the shape of a profile: where it is strong, where it is weak, and how two profiles differ. It is poor at exact numbers, because lengths that point different ways are hard to compare. Where people have to read or rank the values, use a Bar Chart.",
    },
    {
      id: "order",
      title: "The order changes the picture",
      text: "The chart keeps the order of your rows. Another order gives the same numbers another outline and another area, so the size of the tinted area means nothing by itself. Put qualities that belong together side by side, and keep one order for charts that people compare.",
    },
    {
      id: "gaps",
      title: "Missing values",
      text: "A quality without a value breaks the outline, and the tint stays open there. It isn't drawn as zero, which would look like a collapse that never happened. The slider, the tooltip and the table say `noValueLabel`.",
    },
    {
      id: "own-scales",
      title: "Qualities with different units",
      text: "One scale only makes sense where all qualities are measured alike, such as scores from 0 to 100. For kilowatts beside litres, put each quality's maximum in a field and name it in `maxKey`. The tooltip then has the number and its share of the maximum. A quality without a maximum above zero has no place on its spoke, and only its number is given.",
    },
    layoutNote(
      "A Radar Chart is as wide as its place, up to 20, 24 or 32rem with `size`, and as high as its circle and its names need. Names wrap beside the circle and are never cut. Under 20rem they turn into numbers, with a key below the circle.",
      "In a right-to-left page the legend and the key follow the page, and the spokes still run clockwise from the top.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the plot, at the first quality, or at the one you left." },
    {
      keys: "Arrow Right or Arrow Up",
      action: "Moves to the next quality, clockwise, and from the last to the first.",
    },
    {
      keys: "Arrow Left or Arrow Down",
      action: "Moves to the previous quality, and from the first to the last.",
    },
    { keys: "Home or End", action: "Moves to the first or the last quality." },
    { keys: "Escape", action: "Hides the tooltip." },
  ],
  accessibility:
    "The chart is a figure named by label, and described by description or by a summary in words. Its plot is one stop in the Tab order, a slider that goes from quality to quality and reads each with its values. Touch users tap or slide sideways, and the page still scrolls. A table of every value follows the plot for screen readers. Series differ by the dash of their outline as well as by colour. In forced colours the tints go and the outlines stay.",
  motion:
    "Outlines glide to new values in 200 ms. With reduced motion and in a hidden tab they are there at once. The tooltip follows the pointer at once.",
  variables: [
    {
      name: "--glowyx-radar-chart-width",
      default: "24rem",
      description: "How wide the web gets at most.",
      part: "radar-chart-body",
    },
  ],
} as const satisfies Item;
