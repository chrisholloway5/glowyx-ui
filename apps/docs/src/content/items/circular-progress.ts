import type {
  CircularProgressOwnProps,
  CircularProgressProps,
  CircularProgressValueProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const progressRows: PropDocs<
  CircularProgressOwnProps &
    Pick<CircularProgressProps, "value" | "min" | "max" | "format" | "locale" | "getAriaValueText">
> = {
  value: {
    type: "number | null",
    description:
      "How far the task has got. null is for one whose length isn't known: a part of the ring turns. Required.",
  },
  min: { type: "number", default: "0", description: "The value at which the ring is empty." },
  max: { type: "number", default: "100", description: "The value at which the ring is full." },
  status: {
    type: '"running" | "complete" | "error"',
    default: '"running"',
    description:
      "How it ended, if it has. complete fills the ring and turns the figure into a tick. error leaves it where it stopped, with a cross.",
  },
  tone: {
    type: '"brand" | "default" | "info" | "success" | "warning" | "error"',
    default: '"brand"',
    description: "The colour. A complete one is always green and a failed one red.",
  },
  size: {
    type: '"xs" | "sm" | "md" | "lg" | "xl"',
    default: '"md"',
    description:
      "16, 24, 40, 64 or 96px wide, which grow with the text. A class such as w-20 sets another width. xs and sm have no room for anything in the middle.",
  },
  thickness: {
    type: '"thin" | "normal" | "thick"',
    default: '"normal"',
    description: "How heavy the line is, in proportion to the size.",
  },
  shape: {
    type: '"ring" | "arc" | "half"',
    default: '"ring"',
    description: "A whole ring, one with a quarter open at the bottom, or its upper half.",
  },
  showTrack: {
    type: "boolean",
    default: "true",
    description: "The pale ring behind, which shows what is left.",
  },
  completeLabel: {
    type: "string",
    default: '"Complete"',
    description: 'What a screen reader says once it is complete, such as "Report uploaded".',
  },
  errorLabel: {
    type: "string",
    default: '"Failed"',
    description: "What a screen reader says when it has failed.",
  },
  format: {
    type: "Intl.NumberFormatOptions",
    description:
      "Formats the value itself, for the figure and for screen readers. Without it both are the percentage of the way from min to max.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the figure. Without it, the visitor's.",
  },
  getAriaValueText: {
    type: "(formattedValue: string, value: number | null) => string",
    description: 'What a screen reader reads as the value, such as "Step 3 of 5".',
  },
};

const valueRows = {
  children: {
    type: "(formattedValue, value) => ReactNode",
    description: "Replaces the figure with what the function returns.",
  },
} satisfies Partial<PropDocs<CircularProgressValueProps>>;

export default {
  kind: "component",
  id: "circular-progress",
  title: "Circular Progress",
  description: "How far something has got, as a ring, with the number or an icon in it.",
  category: "feedback",
  keywords: ["progress ring", "circle", "percentage", "upload", "loading", "spinner", "radial"],
  imports: ["CircularProgress", "CircularProgressLabel", "CircularProgressValue"],
  usage:
    'export function Upload() {\n  return (\n    <CircularProgress value={68} size="lg">\n      <CircularProgressValue />\n      <CircularProgressLabel>Uploading photos</CircularProgressLabel>\n    </CircularProgress>\n  );\n}',
  examples: [
    "circular-progress-basic",
    "circular-progress-unknown-length",
    "circular-progress-outcomes",
    "circular-progress-around-avatar",
    "circular-progress-in-a-button",
    "circular-progress-shapes",
  ],
  exampleTitles: { "circular-progress-around-avatar": "Around a picture" },
  notes: [
    {
      id: "middle",
      title: "What stands in the middle",
      text: "All children but the label are centred in the ring: a `CircularProgressValue`, an icon, an Avatar, a word. In a `half` they stand on its base line. The sizes `xs` and `sm` hide them.",
    },
    {
      id: "ended",
      title: "How it ended",
      text: "A value of 100 isn't the end: a server may still be at work on the last byte. So say it with `status` once you know. A screen reader then hears it, once.",
      code: '<CircularProgress value={value} status={error ? "error" : done ? "complete" : "running"}>',
    },
    {
      id: "rounding",
      title: "Honest figures",
      text: "The figure says 100% only at the end, and never 0% once something has happened: 99.6 is written as 99%. With a `format` of your own, the rounding is yours.",
    },
    {
      id: "which",
      title: "Ring, bar or spinner",
      text: "Take Progress where there is room for a line, since people judge a length better than an angle. Take Spinner for a wait that is over in a moment.",
    },
  ],
  props: [
    {
      component: "CircularProgress",
      rows: progressRows,
      inherits: everyPropOf("progress", "Base UI Progress"),
    },
    {
      component: "CircularProgressValue",
      rows: valueRows,
      inherits: everyPropOf("progress", "Base UI Progress"),
    },
  ],
  variants: {
    axes: {
      shape: ["ring", "arc", "half"],
      size: ["xs", "sm", "md", "lg", "xl"],
      thickness: ["thin", "normal", "thick"],
      status: ["running", "indeterminate", "complete", "error"],
      tone: ["brand", "default", "info", "success", "warning", "error"],
    },
    except: [
      { when: { size: ["xs"], thickness: ["thick"] }, why: "At 16px it would be a disc." },
      {
        when: { shape: ["arc", "half"], size: ["xs", "sm"] },
        why: "So small, an open ring looks like a drawing error.",
      },
      {
        when: { shape: ["arc", "half"], status: ["indeterminate"] },
        why: "Work of unknown length looks best as a whole ring.",
      },
      {
        when: {
          status: ["complete", "error"],
          tone: ["default", "info", "success", "warning", "error"],
        },
        why: "How it ended sets the colour, whatever the tone was.",
      },
    ],
  },
  accessibility:
    "A progressbar, named by a CircularProgressLabel, aria-label or aria-labelledby: in development the console says when it has none. It reads the same figure that is shown, and \"indeterminate progress\" while the length isn't known. The changing value isn't announced, but how it ended is. In forced colours the ring has the system's highlight colour.",
  motion:
    "The ring moves to a new value over 150 ms. With the value null a quarter of it turns, and with reduced motion that is a still, dashed ring. The first number after that begins at its place, without winding there.",
  variables: [
    {
      name: "--glowyx-circular-progress-size",
      default: "2.5rem",
      description: "How large the ring is.",
    },
  ],
} as const satisfies Item;
