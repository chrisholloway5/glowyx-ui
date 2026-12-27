import type { SpinnerOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const spinnerProps: PropDocs<SpinnerOwnProps> = {
  variant: {
    type: '"arc" | "track" | "double" | "spokes" | "comet"',
    default: '"arc"',
    description:
      "arc is most of a ring, track a short arc on a faint ring, double two arcs that turn against each other, spokes twelve lines, and comet a ring that fades out behind its head.",
  },
  size: {
    type: '"xs" | "sm" | "md" | "lg" | "xl"',
    default: '"sm"',
    description: "12, 16, 24, 40 or 64px. A size in className, such as size-8, wins.",
  },
  label: {
    type: "string",
    default: '"Loading"',
    description: 'Text a screen reader reads for the spinner. Default "Loading".',
  },
  delay: {
    type: "number",
    default: "0",
    description: "Milliseconds before it shows. Its room is there from the start.",
  },
  speed: {
    type: "number",
    default: "1",
    description:
      "2 turns twice as fast. Anything that isn't above 0 counts as 1, which is a round a second.",
  },
  decorative: {
    type: "boolean",
    default: "false",
    description:
      "Leaves out the status region and its text, for a spinner inside something that says by itself that it is busy.",
  },
};

export default {
  kind: "component",
  id: "spinner",
  title: "Spinner",
  description: "A spinning mark that says something is loading.",
  category: "feedback",
  keywords: ["loader", "loading", "busy", "activity indicator", "throbber", "wait"],
  imports: ["Spinner"],
  usage: "export function Loading() {\n  return <Spinner />;\n}",
  examples: [
    "spinner-basic",
    "spinner-looks",
    "spinner-sizes",
    "spinner-delayed",
    "spinner-on-colour",
  ],
  exampleTitles: {
    "spinner-delayed": "Only when it takes a while",
    "spinner-on-colour": "On a colour and on a picture",
  },
  notes: [
    {
      id: "which",
      title: "Which look",
      text: "`arc` and `spokes` are the plainest beside text. `track` is the clearest on a filled button or on a picture, since its faint ring stays in place. `comet` and `double` suit a large empty area.",
    },
    {
      id: "delay",
      title: "Don't flash",
      text: "Work that is done in a quarter of a second needs no spinner: one that comes and goes at once makes an app feel slower. Give it a `delay` of 300 or so. Screen readers hear the label from the start, so for work that is mostly quick put the spinner on the page only when it is needed.",
    },
    {
      id: "decorative",
      title: "Beside a word",
      text: "A spinner beside a text that says the same is `decorative`, or the page says it twice. A Button with `loading` brings its own.",
      code: '<p role="status">\n  <Spinner decorative /> Saving your changes\n</p>',
    },
  ],
  props: [{ component: "Spinner", rows: spinnerProps, inherits: renderNote("span") }],
  variants: {
    axes: {
      variant: ["arc", "track", "double", "spokes", "comet"],
      size: ["xs", "sm", "md", "lg", "xl"],
    },
  },
  accessibility:
    'It has role status and holds the hidden text "Loading", which screen readers read (set label to change it). Next to text that already says so, make it decorative. The faint ring of track is only an ornament: the arc on it has the full colour of the text.',
  motion:
    "It turns once a second, as one box, so it stays smooth while the page is busy. With reduced motion it holds still, in a shape that still reads as loading.",
  variables: [
    {
      name: "--glowyx-spinner-size",
      default: "var(--glowyx-icon-md, 1rem)",
      description: "The width and height of one without a size, which is sm.",
    },
    {
      name: "--glowyx-spinner-stroke",
      type: "number",
      default: "revert-layer",
      description:
        "How thick the line is, in units of 24 to its width; comet keeps its own. By itself it goes by the size.",
      part: ["spinner-icon", "spinner-arc"],
    },
  ],
} as const satisfies Item;
