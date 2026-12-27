import type { ProgressOwnProps, ProgressProps, ProgressValueProps } from "glowyx-ui";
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
    description: "The value at which the bar is full. steps takes its place.",
  },
  size: {
    type: '"xs" | "sm" | "md" | "lg"',
    default: '"md"',
    description: "How high the bar is: 4, 6, 8 or 16px, which grow with the page's text size.",
  },
  tone: {
    type: '"default" | "brand" | "info" | "success" | "warning" | "error"',
    default: '"brand"',
    description: "The colour of the bar.",
  },
  buffer: {
    type: "number",
    description:
      "How much is ready ahead of value, such as the part of a film that is loaded. It is drawn paler and not read out.",
  },
  steps: {
    type: "number",
    description:
      'Draws so many equal pieces, for a count of steps. value is then how many are done, and is written and read as "Step 2 of 5". 2.5 fills half of the third. More than 30 are drawn as one bar.',
  },
  stepText: {
    type: "(value: number, steps: number) => string",
    default: '"Step 2 of 5"',
    description: "The words for steps, for another language or another thing that is counted.",
  },
  format: {
    type: "Intl.NumberFormatOptions",
    description:
      "How ProgressValue and the value read by screen readers are formatted. Without it, both are the percentage of the way from min to max. With it, the value itself is written, so a percent style needs values from 0 to 1 and max={1}.",
  },
} satisfies Partial<PropDocs<ProgressProps>> & PropDocs<ProgressOwnProps>;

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
  examples: ["progress-basic", "progress-indeterminate", "progress-steps", "progress-buffer"],
  exampleTitles: {
    "progress-steps": "A count of steps",
    "progress-buffer": "What is ready ahead",
  },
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
  variants: {
    axes: {
      state: ["running", "complete", "unknown"],
      kind: ["bar", "steps", "buffer"],
      size: ["xs", "sm", "md", "lg"],
      tone: ["brand", "default", "info", "success", "warning", "error"],
    },
    except: [
      {
        when: { state: ["unknown"], kind: ["steps", "buffer"] },
        why: "Without a value there are no steps to count and nothing to be ahead of.",
      },
      {
        when: { state: ["complete"], kind: ["buffer"] },
        why: "Behind a full bar there is nothing to see of it.",
      },
      {
        when: {
          size: ["xs", "sm", "lg"],
          tone: ["default", "info", "success", "warning", "error"],
        },
        why: "A tone is the same at every size.",
      },
      {
        when: {
          state: ["complete", "unknown"],
          tone: ["default", "info", "success", "warning", "error"],
        },
        why: "A tone is the same in every state.",
      },
    ],
  },
  accessibility:
    'Name every bar with a ProgressLabel, or with aria-label on Progress. Screen readers read the value as a percentage, unless you pass format, and a bar with no value as "indeterminate progress". With steps they read "Step 2 of 5".',
  motion:
    "The bar moves to a new value over 150 ms. A bar with no value slides across the track, again and again, from the start of the line to its end; with reduced motion it holds still, as pale stripes across the whole track. It prints as stripes too.",
  variables: [
    {
      name: "--glowyx-progress-size",
      default: "0.5rem",
      description: "How thick the bar is at the size md, in Progress Sections too.",
      part: ["progress-track", "progress-step"],
    },
    {
      name: "--glowyx-progress-radius",
      type: "radius",
      default: "calc(var(--radius) * 4)",
      description: "The corner of track and bar, in Progress Sections too.",
      part: ["progress-track", "progress-indicator", "progress-step"],
    },
    {
      name: "--glowyx-progress-fill",
      type: "color",
      default: "var(--primary)",
      description: "The filled part, unless `tone` names another colour.",
      part: ["progress-indicator", "progress-step-fill"],
    },
  ],
} as const satisfies Item;
