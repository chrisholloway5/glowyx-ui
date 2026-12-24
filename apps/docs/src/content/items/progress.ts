import type { ProgressProps, ProgressValueProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const progressProps = {
  value: {
    type: "number | null",
    description:
      "How far the task has got. null shows a bar that slides, for a task whose length isn't known.",
  },
  min: {
    type: "number",
    default: "0",
    description: "The value at which the bar is empty.",
  },
  max: {
    type: "number",
    default: "100",
    description: "The value at which the bar is full.",
  },
  format: {
    type: "Intl.NumberFormatOptions",
    description:
      "How ProgressValue and the value read by screen readers are formatted. Without it, both are the percentage of the way from min to max. With it, the value itself is written, so a percent style needs values from 0 to 1 and max={1}.",
  },
} satisfies Partial<PropDocs<ProgressProps>>;

const progressValueProps = {
  children: {
    type: "(formattedValue, value) => ReactNode",
    description: "Replaces the formatted value with what the function returns.",
  },
} satisfies Partial<PropDocs<ProgressValueProps>>;

export default {
  kind: "component",
  id: "progress",
  title: "Progress",
  description: "A bar that shows how far a task has got, or that it is under way.",
  category: "feedback",
  keywords: ["progress bar", "loading bar", "percentage", "upload", "meter"],
  imports: ["Progress", "ProgressLabel", "ProgressValue"],
  usage:
    "export function Upload() {\n  return (\n    <Progress value={60}>\n      <ProgressLabel>Uploading report</ProgressLabel>\n      <ProgressValue />\n    </Progress>\n  );\n}",
  examples: ["progress-basic", "progress-indeterminate"],
  props: [
    {
      component: "Progress",
      rows: progressProps,
      inherits: everyPropOf("progress", "Base UI Progress"),
    },
    {
      component: "ProgressValue",
      rows: progressValueProps,
      inherits: everyPropOf("progress", "Base UI Progress"),
    },
  ],
  variants: { axes: { state: ["running", "complete", "unknown"] } },
  accessibility:
    'Name every bar with a ProgressLabel, or with aria-label on Progress. Screen readers read the value as a percentage, unless you pass format, and a bar with no value as "indeterminate progress".',
  motion:
    "The bar moves to a new value over 150 ms. A bar with no value slides across the track, again and again, from the start of the line to its end; with reduced motion it holds still, as pale stripes across the whole track. It prints as stripes too.",
  variables: [
    { name: "--glowyx-progress-size", default: "0.5rem", description: "How thick the bar is." },
    {
      name: "--glowyx-progress-radius",
      type: "radius",
      default: "calc(var(--radius) * 4)",
      description: "The corner of track and bar.",
    },
  ],
} as const satisfies Item;
