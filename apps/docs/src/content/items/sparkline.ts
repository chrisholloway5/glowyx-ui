import type { SparklineOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartColoursNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const sparklineProps: PropDocs<SparklineOwnProps> = {
  data: {
    type: "readonly (number | null)[]",
    description: "The values, oldest first. null leaves a gap.",
  },
  label: {
    type: "string",
    description:
      "Accessible name. With it, the sparkline is an image named by it, and aria-label or aria-labelledby does the same. With none of them it is hidden as decoration, so say the trend in text beside it.",
  },
  summary: {
    type: "boolean",
    default: "false",
    description:
      'Names it by its data where it has no other name, such as "From 12 to 31, highest 40".',
  },
  text: {
    type: "Partial<SparklineText>",
    description:
      "The words of that name in another language, with places in braces: change, same, one, none, missing and winLoss.",
  },
  format: {
    type: "Intl.NumberFormatOptions",
    description: "How that name writes its numbers.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: '"en-US"',
    description: "The language of those numbers.",
  },
  variant: {
    type: '"line" | "step" | "bar" | "win-loss"',
    default: '"line"',
    description:
      "A line, steps for a value that holds until the next, bars from zero, or bars of one length above and below for a plain yes or no.",
  },
  mark: {
    type: '"last" | "extremes" | "none"',
    default: '"last"',
    description: "Which values stand out: the latest, the highest and the lowest, or none.",
  },
  band: {
    type: "{ from: number; to: number }",
    description: "The normal range, shaded. It widens the scale, so it is always in sight.",
  },
  target: {
    type: "number",
    description: "A dashed line at this value. It widens the scale too.",
  },
  min: {
    type: "number",
    default: "the lowest value",
    description:
      "The low end of the scale. Values below it are cut at the edge. Bars have zero whatever you say.",
  },
  max: {
    type: "number",
    default: "the highest value",
    description: "The high end of the scale.",
  },
  area: {
    type: "boolean",
    default: "false",
    description: "Fills a soft glow under the line.",
  },
  color: {
    type: "string",
    default: "var(--chart-1)",
    description: "Any CSS colour.",
  },
  tone: {
    type: '"series" | "sign"',
    default: '"series"',
    description:
      "One colour, or one for up and one for down: each bar by its sign, a line by whether it ends higher than it began.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "64 by 20px, 96 by 32px or 160 by 48px.",
  },
};

export default {
  kind: "chart",
  id: "sparkline",
  title: "Sparkline",
  description: "The shape of a trend, small enough to sit beside a number.",
  category: "charts",
  keywords: [
    "mini chart",
    "inline chart",
    "trend line",
    "small chart",
    "win loss",
    "bars",
    "target",
  ],
  imports: ["Sparkline"],
  usage:
    "export function WeeklySales() {\n  const sales = [1480, 1620, 1550, 1790, 1860, 2040, 2140];\n\n  return (\n    <p>\n      $12,480 <Sparkline data={sales} /> up 8% on last week\n    </p>\n  );\n}",
  examples: [
    "sparkline-basic",
    "sparkline-area",
    "sparkline-table",
    "sparkline-bars",
    "sparkline-win-loss",
    "sparkline-band",
    "sparkline-named",
  ],
  props: [{ component: "Sparkline", rows: sparklineProps, inherits: renderNote("span") }],
  variants: {
    axes: {
      variant: ["line", "step", "bar", "win-loss"],
      mark: ["last", "extremes", "none"],
      context: ["none", "area", "band", "target"],
      size: ["sm", "md", "lg"],
    },
    except: [
      {
        when: { variant: ["bar", "win-loss"], context: ["area"] },
        why: "Bars have no line to glow under.",
      },
      {
        when: { variant: ["win-loss"], context: ["band", "target"] },
        why: "Wins and losses are all as long, so there is no scale for a range or a target.",
      },
    ],
  },
  notes: [
    {
      id: "one-scale",
      title: "One scale or each its own",
      text: "By itself each Sparkline fills its height, which answers how each row moved. In a table where people also ask which row is larger, give all of them the same `min` and `max`: then a low line is a small number, and a flat one hardly changed.",
    },
    {
      id: "bars",
      title: "Bars",
      text: "Bars always stand on zero, because they are read by their length. A Sparkline has room for 20, 30 or 60 of them, by `size`. With more values each bar is the mean of a few neighbours. Wins and losses are never joined: past those numbers their bars get thinner, so give only as many as people should tell apart.",
    },
    {
      id: "layout",
      title: "Size and layout",
      text: "A Sparkline is 6rem wide and 2rem tall, in line with the text around it. With `size` it is 4 or 10rem wide. Pass `className` to change that, such as `h-6 w-16`. Without Tailwind, set `width` and `height` in `style` instead. To fill what text leaves of a flex row, use `flex-1`: `w-full` would push the text or the line out of it. The line runs from the lowest value to the highest, not from zero, so a small change can fill the whole height. It doesn't mirror in right-to-left pages, so time runs left to right.",
    },
    chartColoursNote,
  ],
  accessibility:
    'Without label, aria-label or aria-labelledby it is decorative and hidden from assistive tech, so say the number and its trend in text beside it. With one of them it is an image with that name, so let the name say the trend, such as "Revenue, rising over 30 days", or let summary write the first, the last and the highest value. To link it, put it inside a link instead of rendering it as one.',
  motion: "It doesn't move.",
  variables: [
    {
      name: "--glowyx-sparkline-height",
      default: "2rem",
      description: "How high the line is.",
    },
    {
      name: "--glowyx-sparkline-width",
      default: "6rem",
      description: "How wide the line is.",
    },
    {
      name: "--glowyx-sparkline-dot-size",
      default: "0.375rem",
      description: "How large the dot at the last value is.",
      part: "sparkline-dot",
    },
  ],
} as const satisfies Item;
