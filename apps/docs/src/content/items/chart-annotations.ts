import type { ChartAnnotationsProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs, PropRow } from "../types.ts";

const partRows = {
  items: { type: "ChartAnnotation[]", description: "What to draw. The table above has the kinds." },
  layer: {
    type: '"back" | "front"',
    default: "both",
    description:
      "Bands belong below the marks and lines above them. A plot draws its two layers itself.",
  },
  betweenLabel: {
    type: "string",
    default: '"{from} to {to}"',
    description: "Joins the two ends of a band in words.",
  },
} satisfies PropDocs<ChartAnnotationsProps>;

const kindRows = {
  line: {
    type: "{ axis, at, label?, tone?, dash? }",
    description:
      "A target or a limit, or a moment. On the value axis `at` is a number, which the axis then always reaches; on the index axis it is a row's text, a time or a number. On an axis of times it is a date.",
  },
  band: {
    type: "{ axis, from, to, label?, tone? }",
    description: "A shaded stretch between two places of either axis.",
  },
  event: {
    type: '{ at, label, description?, icon?: "flag" | "dot" | "number" }',
    description:
      "A round marker on the index axis. Those nearer than 24px share one, with their number.",
  },
  note: { type: "{ at, value, text }", description: "A few words at one point of the plot." },
  "average, median, trend": {
    type: "{ series?, label? }",
    description:
      "Worked out from the values in sight, of the first series unless you name one by its key, and in a stack always of the whole. With several series the label says whose it is. None is drawn for fewer than two values.",
  },
} satisfies Record<string, PropRow>;

export default {
  kind: "chart",
  id: "chart-annotations",
  title: "Chart Annotations",
  description: "Targets, limits, shaded periods, events and notes drawn over a chart.",
  category: "charts",
  keywords: ["reference line", "target line", "threshold", "trend line", "markers", "goal"],
  imports: ["AreaChart"],
  usage:
    'export function Sales() {\n  const months = [\n    { month: "Jan", sales: 62 },\n    { month: "Feb", sales: 71 },\n    { month: "Mar", sales: 84 },\n  ];\n\n  return (\n    <AreaChart\n      data={months}\n      index="month"\n      series={[{ key: "sales", label: "Sales" }]}\n      annotations={[{ type: "line", axis: "value", at: 120, label: "Goal", tone: "success" }]}\n      label="Sales against the goal"\n    />\n  );\n}',
  examples: [
    "chart-annotations-basic",
    "chart-annotations-band",
    "chart-annotations-events",
    "chart-annotations-limits",
    "chart-annotations-trend",
  ],
  props: [
    { component: "annotations", rows: kindRows },
    { component: "ChartAnnotations", rows: partRows },
  ],
  variants: {
    axes: {
      type: ["line", "band", "event", "note", "average", "trend"],
      axis: ["value", "index"],
      tone: ["default", "success", "warning", "error"],
    },
    except: [
      {
        when: {
          type: ["event", "note", "average", "trend"],
          tone: ["success", "warning", "error"],
        },
        why: "Only lines and bands have a tone.",
      },
      {
        when: { type: ["event", "note", "average", "trend"], axis: ["index"] },
        why: "Only lines and bands stand on either axis.",
      },
    ],
  },
  notes: [
    {
      id: "in-a-chart",
      title: "In a chart",
      text: "A chart on a Chart Frame, such as Area Chart, takes them as `annotations`, a list of plain data, and draws them itself. `ChartAnnotations` is for a chart that you build: it stands inside `ChartPlot` and takes the same list as `items`.",
    },
    {
      id: "places",
      title: "Places on the index axis",
      text: "`at`, `from` and `to` are the row's text as the chart writes it, or a date or a number with `indexScale`. A text that the data doesn't have draws nothing and is in no list, so there is no line at a wrong place. Of two rows with the same text the first counts.",
    },
  ],
  accessibility:
    "Every annotation is in a list after the chart's table for screen readers, such as Goal: 120. When the slider comes to a row with an event, a shaded stretch or a note, it says that too. Tones differ by their dash and their label, never by colour alone.",
  size: {
    limit: 4_500,
    why: "It holds seven kinds of annotation with their labels, and every chart with axes loads them once.",
  },
  variables: [
    {
      name: "--glowyx-chart-annotations-width",
      default: "45cqi",
      description: "The most width of a name. A longer one ends in dots.",
      part: "area-chart-annotation-label",
    },
    {
      name: "--glowyx-chart-annotations-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.75)",
      description: "The corner of a name.",
      part: "area-chart-annotation-label",
    },
  ],
} as const satisfies Item;
