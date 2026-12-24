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
};

export default {
  kind: "chart",
  id: "sparkline",
  title: "Sparkline",
  description: "The shape of a trend, small enough to sit beside a number.",
  category: "charts",
  keywords: ["mini chart", "inline chart", "trend line", "small chart"],
  imports: ["Sparkline"],
  usage:
    "export function WeeklySales() {\n  const sales = [1480, 1620, 1550, 1790, 1860, 2040, 2140];\n\n  return (\n    <p>\n      $12,480 <Sparkline data={sales} /> up 8% on last week\n    </p>\n  );\n}",
  examples: ["sparkline-basic", "sparkline-area"],
  props: [{ component: "Sparkline", rows: sparklineProps, inherits: renderNote("span") }],
  variants: { axes: { area: [false, true] } },
  notes: [
    {
      id: "layout",
      title: "Size and layout",
      text: "A Sparkline is 6rem wide and 2rem tall, in line with the text around it. Pass `className` to change that, such as `h-6 w-16`. Without Tailwind, set `width` and `height` in `style` instead. To fill what text leaves of a flex row, use `flex-1`: `w-full` would push the text or the line out of it. The line runs from the lowest value to the highest, not from zero, so a small change can fill the whole height. It doesn't mirror in right-to-left pages, so time runs left to right.",
    },
    chartColoursNote,
  ],
  accessibility:
    'Without label, aria-label or aria-labelledby it is decorative and hidden from assistive tech, so say the number and its trend in text beside it. With one of them it is an image with that name, so let the name say the trend, such as "Revenue, rising over 30 days". To link it, put it inside a link instead of rendering it as one.',
  motion: "It doesn't move.",
} as const satisfies Item;
