import type { BumpChartOwnProps, BumpChartSeries } from "glowyx-ui";
import type { Item } from "../item.ts";
import {
  chartAccessibility,
  chartBaseRows,
  chartDataRows,
  chartFrameMotion,
  chartKeyboard,
} from "../shared/chart-base.ts";
import { chartColoursNote, chartSeriesRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const {
  valueAxis: _valueAxis,
  axisFormat: _axisFormat,
  guide: _guide,
  value: _value,
  defaultValue: _defaultValue,
  onValueChange: _onValueChange,
  ...baseRows
} = chartBaseRows;

const bumpChartProps = {
  data: chartDataRows.data,
  index: chartDataRows.index,
  series: {
    type: "BumpChartSeries[]",
    description:
      "What is ranked: a number field each. From the ninth on they are grey until pointed at or highlighted, unless they have a color of their own.",
  },
  values: {
    type: '"value" | "rank"',
    default: '"value"',
    description:
      "Whether the fields hold values, from which the chart works out the places, or the places themselves.",
  },
  order: {
    type: '"highest" | "lowest"',
    default: '"highest"',
    description: "Which value comes first. First place is on top either way.",
  },
  variant: {
    type: '"line" | "ribbon"',
    default: '"line"',
    description: "Lines with a dot for each place, or ribbons as thick as their values.",
  },
  top: {
    type: "number",
    default: "10",
    description:
      "The last place that is drawn. Whoever stands lower leaves the plot at its lower edge; the table has all.",
  },
  highlight: {
    type: "string | string[]",
    description:
      "The key of a series, or several, that keep their colour while the others are grey.",
  },
  labels: {
    type: '"both" | "end" | "none"',
    default: '"both"',
    description:
      "The names beside the plot: at both ends, at the last period, or in a legend instead. A chart narrower than 28rem has only those at the end.",
  },
  showRank: {
    type: "boolean",
    default: "true",
    description:
      "Writes the place into each dot of a line. Ribbons have no dots, and neither have lines over more than 60 periods.",
  },
  curve: {
    type: '"smooth" | "linear"',
    default: '"smooth"',
    description:
      "Whether lines leave and reach each dot level, or go straight from one to the next.",
  },
  indexScale: chartDataRows.indexScale,
  value: {
    type: "string | null",
    description:
      "The key of the picked series, which stays in front, when you hold it. With it, with defaultValue or with onValueChange, a click, a second tap or Enter picks the line one is on, and a button below the chart does the same.",
  },
  defaultValue: { type: "string | null", description: "The series that is picked to begin with." },
  onValueChange: {
    type: "(value) => void",
    description: "Called with the key that was picked, and with null when it is pressed again.",
  },
  moreText: {
    type: "(count) => string",
    default: "and 7 more",
    description: "What the slider says after the first five places.",
  },
  placeText: {
    type: "(name, place, change) => string",
    default: "Birch: place 2, up 1",
    description:
      "What the slider says of the one line that it follows. place is null without one, and change is how many places it went up, or null when it had none before.",
  },
  ...baseRows,
  grid: { ...baseRows.grid, default: '{ lines: "none" }' },
  legend: { ...baseRows.legend, default: 'with labels="none"' },
} satisfies PropDocs<BumpChartOwnProps>;

export default {
  kind: "chart",
  id: "bump-chart",
  title: "Bump Chart",
  description: "Follows how places in a ranking change over time, with lines or with ribbons.",
  category: "charts",
  size: {
    limit: 5_000,
    why: "Lines, ribbons and columns, dots that lose their numbers, fading ends, pointing between two periods, picking and what the slider says of a place are all its own.",
  },
  keywords: ["ranking", "rank over time", "league table", "standings", "ribbon chart", "top ten"],
  imports: ["BumpChart"],
  usage:
    'export function Standings() {\n  const months = [\n    { month: "Jan", oak: 9, birch: 12, cedar: 7 },\n    { month: "Feb", oak: 18, birch: 16, cedar: 15 },\n    { month: "Mar", oak: 24, birch: 23, cedar: 26 },\n  ];\n\n  return (\n    <BumpChart\n      data={months}\n      index="month"\n      series={[\n        { key: "oak", label: "Oak" },\n        { key: "birch", label: "Birch" },\n        { key: "cedar", label: "Cedar" },\n      ]}\n      label="Places in the league, by points"\n    />\n  );\n}',
  examples: [
    "bump-chart-basic",
    "bump-chart-ribbon",
    "bump-chart-highlight",
    "bump-chart-entering",
    "bump-chart-select",
  ],
  props: [
    { component: "BumpChart", rows: bumpChartProps, inherits: renderNote("figure") },
    {
      component: "BumpChart series",
      rows: chartSeriesRows satisfies PropDocs<BumpChartSeries>,
    },
  ],
  variants: {
    axes: {
      variant: ["line", "ribbon"],
      showRank: ["with", "without"],
      labels: ["both", "end", "none"],
      curve: ["smooth", "linear"],
      size: ["sm", "md", "lg"],
    },
    except: [
      {
        when: { variant: ["ribbon"], showRank: ["without"] },
        why: "Ribbons have no dots to write in.",
      },
    ],
  },
  notes: [
    {
      id: "ties",
      title: "Shared places",
      text: "Equal values share a place and the next one is skipped: 1, 2, 2, 4. In the plot the second of the two stands on the line that is left free, with the same number in its dot, so that both can be read. Whoever was above before stays above.",
    },
    {
      id: "leaving",
      title: "Leaving and coming back",
      text: 'Whatever has no value in a period, or stands lower than `top`, has no dot there. Its line fades out towards the lower edge and comes back the same way. For a published list, such as the ten best sellers, give the places themselves with `values="rank"` and leave out what isn\'t on it.',
    },
    {
      id: "ribbons",
      title: "Ribbons",
      text: 'All periods have one scale: a ribbon twice as thick is a value twice as large, and the period with the largest sum fills the plot. A value of zero or below keeps a hairline, so its place can still be followed. With `values="rank"` there is no value to draw, and all ribbons are as thick as each other.',
    },
    layoutNote(
      "A Bump Chart is 16rem tall, or 10 and 24rem with `size`, and taller when its places need the room. Pass `className` to change that, such as `h-80`: in little height the dots shrink, and lose their numbers before those can't be read.",
      "The plot doesn't mirror in a right-to-left page, so the lines, the names at their ends and the arrow keys follow the screen, while the tooltip and the table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    ...chartKeyboard.filter(({ keys }) => !keys.startsWith("Arrow") && !keys.startsWith("Enter")),
    { keys: "Arrow Left or Arrow Right", action: "Moves to the previous or the next period." },
    {
      keys: "Arrow Up or Arrow Down",
      action:
        "Follows one line, the next one up or down in that period. After the last come all of them again.",
    },
    {
      keys: "Enter or Space",
      action: "Picks the line that is followed, in a chart whose lines can be picked.",
    },
  ],
  accessibility: `${chartAccessibility} On each period the slider says the first five places; on a line that it follows, the place and how far it moved. The table has every place with its value.`,
  motion: chartFrameMotion,
} as const satisfies Item;
