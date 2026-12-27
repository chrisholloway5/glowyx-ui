import type { IllustrationOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const illustrationProps: PropDocs<IllustrationOwnProps> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "96, 160 or 240px wide, and never wider than its parent. The small one leaves out the parts with data-detail.",
  },
  tone: {
    type: '"primary" | "neutral" | "warm"',
    default: '"primary"',
    description: "The colour of the accent and of the light behind the picture.",
  },
  label: {
    type: "string",
    description:
      "What the picture shows, when it says more than the words beside it. Without it, screen readers pass over the picture.",
  },
  animated: {
    type: "boolean",
    default: "false",
    description: "Moves the parts with data-draw and data-pop once, as the picture appears.",
  },
};

export default {
  kind: "component",
  id: "illustration",
  title: "Illustration",
  description: "The frame for a picture beside a message: its size, colours and movement.",
  category: "data-display",
  keywords: ["picture", "spot illustration", "empty state", "svg", "drawing", "artwork"],
  imports: ["Illustration"],
  usage:
    'export function NothingHere() {\n  return (\n    <Illustration>\n      <rect x="50" y="35" width="100" height="80" rx="8" fill="var(--glowyx-art-surface)" />\n      <path d="M66 58h68M66 74h40" />\n      <circle cx="146" cy="110" r="16" fill="var(--glowyx-art-accent)" stroke="none" />\n    </Illustration>\n  );\n}',
  examples: [
    "illustration-basic",
    "illustration-tones",
    "illustration-in-dark-mode",
    "illustration-animated",
  ],
  notes: [
    {
      id: "drawing",
      title: "Drawing a picture",
      text: "The children are plain SVG shapes on a grid of 200 by 150 units, and `Illustration` is the svg around them. A shape has a line of 2 units with round ends and no fill until you give it one. Keep the subject in the middle 120 units, where the light is. A gradient, a mask or a clip needs an id of its own: make it with `useId`, or two pictures on one page share it.",
    },
    {
      id: "colours",
      title: "Its colours",
      text: "Use these variables as `fill` and `stroke`, and the picture follows the theme and the mode. `--glowyx-art-line` is the lines, `--glowyx-art-surface` a card or a sheet, `--glowyx-art-soft` a tint of the accent, `--glowyx-art-accent` the one strong colour, `--glowyx-art-glow` the light. On the accent, draw in `--glowyx-art-surface`. A colour of your own for one picture:",
      code: '<Illustration className="[--glowyx-art-accent:var(--success)]">{shapes}</Illustration>',
    },
    {
      id: "small",
      title: "Small pictures",
      text: "Give `data-detail` to stars, dots and other small parts. At the size `sm` they are left out, because they would be specks.",
    },
    {
      id: "moving",
      title: "Moving parts",
      text: "With `animated`, a line with `data-draw` draws itself and a part with `data-pop` grows into its place. A line that draws itself needs `pathLength={1}` and otherwise fades in. So does a part with a `transform` of its own: put `data-pop` on a `g` around it and it grows. Leave `animated` out of a list that people filter: the picture would move each time the list is empty.",
      code: '<path data-draw="" pathLength={1} d="M60 80l12 12 24-24" />',
    },
    {
      id: "words",
      title: "No words in the picture",
      text: "Text in a drawing can't be translated, doesn't grow with the reader's text and is lost to screen readers. Put it below the picture.",
    },
  ],
  props: [
    {
      component: "Illustration",
      rows: illustrationProps,
      inherits: {
        text: "Also takes its shapes as children, className, a ref and any attribute of an svg. All of them on",
        label: "MDN",
        href: "https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/svg",
      },
    },
  ],
  variants: { axes: { size: ["sm", "md", "lg"], tone: ["primary", "neutral", "warm"] } },
  accessibility:
    "Hidden from screen readers, because the heading beside it says the same. With label it is an image with that name. In forced colours the lines and the accent have the text's colour, the surfaces that of the page, and the light goes.",
  motion:
    "Still unless you set animated. Then its marked parts move once in just over half a second, by CSS alone. With reduced motion the finished picture is there at once.",
  variables: [
    {
      name: "--glowyx-illustration-width",
      default: "10rem",
      description: "How wide it is.",
    },
  ],
} as const satisfies Item;
