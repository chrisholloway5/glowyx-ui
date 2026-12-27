import type { WeightTextOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const weightTextProps: PropDocs<WeightTextOwnProps> = {
  children: {
    type: "string | number | (string | number)[]",
    description: "The text: a string, a number, or a mix such as `Hello {name}`. No elements.",
  },
  motion: {
    type: '"hover" | "breathe" | "wave" | "scroll"',
    default: '"hover"',
    description:
      "What changes the weight: the pointer or the focus on the link or button around it, a slow swell of the whole text, a wave through the letters, or its way to the middle of the window.",
  },
  light: {
    type: "number",
    default: "300",
    description: "The light end, from 100 to 900.",
  },
  heavy: {
    type: "number",
    default: "800, or 700 in dark mode",
    description: "The heavy end, from 100 to 900. Bold type looks fatter on black.",
  },
  from: {
    type: '"light" | "heavy"',
    default: '"light"',
    description: "Which of the two it rests at.",
  },
  order: {
    type: '"start" | "center" | "end" | "edges" | "scattered"',
    default: '"start"',
    description: "Which letters change first, with hover and wave.",
  },
  duration: {
    type: "number",
    default: "3, or 0.4 with hover",
    description:
      "Seconds for a cycle of breathe and wave, or for one letter with hover. A bigger number is slower.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description: "Leaves it at rest until it is false again.",
  },
};

export default {
  kind: "effect",
  id: "weight-text",
  title: "Weight Text",
  description: "Letters of a variable font that grow bolder and lighter without moving the line.",
  category: "text-effects",
  keywords: [
    "variable font",
    "font weight animation",
    "breathing text",
    "bold on hover",
    "layout shift",
    "text pressure",
  ],
  imports: ["WeightText"],
  usage:
    'export function Harbours() {\n  return (\n    <a href="/harbours">\n      <WeightText>Harbours</WeightText>\n    </a>\n  );\n}',
  notes: [
    {
      id: "font",
      title: "The font",
      text: "It needs a font with a weight axis, loaded with its whole range: `font-weight: 100 900` in `@font-face`, or the variable package of Fontsource. With a font that has only some weights, the letters go from one to the next in steps.",
    },
    {
      id: "nothing-moves",
      title: "Why nothing moves",
      text: "Bold letters are wider. So each word has the room of its heaviest form from the start, and the letters change inside it. At rest the spaces look a little wider for that; a small negative `word-spacing` takes some of it back. An underline follows the letters and leaves that room free: for a line under a whole link, give it a border.",
    },
    {
      id: "length",
      title: "Long text",
      text: "A new weight lays the text out again, which costs more than moving it. With more than 40 letters the whole text changes as one, and the loops show about 30 weights a second. It is for a title or a menu and not for a paragraph.",
    },
    {
      id: "scripts",
      title: "Arabic, Hindi, Japanese",
      text: "Words whose letters hang together change as one. A text without spaces, and one that mixes both directions, has the room of its heaviest form as a whole: its lines may break in another place while it changes.",
    },
  ],
  examples: ["weight-text-menu", "weight-text-headline", "weight-text-scroll"],
  picture: { example: "weight-text-headline" },
  exampleTitles: {
    "weight-text-menu": "Links that grow bold",
    "weight-text-headline": "A wave, with a pause button",
    "weight-text-scroll": "Titles that gain weight",
  },
  props: [{ component: "WeightText", rows: weightTextProps, inherits: renderNote("span") }],
  panel: {
    controls: {
      WeightText: {
        light: { range: [100, 900, 50] },
        heavy: { range: [100, 900, 50] },
        duration: { range: [0.2, 6, 0.2] },
      },
    },
  },
  variants: {
    axes: {
      motion: ["hover", "breathe", "wave", "scroll"],
      from: ["light", "heavy"],
      order: ["start", "center", "scattered"],
    },
    except: [
      {
        when: { motion: ["breathe", "scroll"], order: ["center", "scattered"] },
        why: "The whole text changes as one, so no letter is first.",
      },
    ],
  },
  accessibility:
    "Screen readers get the text once, as one sentence, and people can select and copy it. Thin letters are hard to read: below a weight of 300 take 24px or more. With hover, focus from the keyboard does the same as the pointer.",
  motion:
    "breathe and wave stop off screen and when paused is set. They go on by themselves, so give people a button that pauses them. With reduced motion the text rests at its weight, and with hover it changes at once.",
} as const satisfies Item;
