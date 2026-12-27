import type { HoverSwapOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const hoverSwapProps: PropDocs<HoverSwapOwnProps> = {
  to: {
    type: "ReactNode",
    default: "the children once more",
    description:
      "What comes in: words, or an icon with words. Touch screens and screen readers never get it.",
  },
  direction: {
    type: '"up" | "down" | "start" | "end"',
    default: '"up"',
    description: "Which way both roll. start and end follow the reading direction.",
  },
  by: {
    type: '"whole" | "letter"',
    default: '"whole"',
    description:
      "Rolls all at once, or one letter after another. By letter goes with plain text that rolls up or down and has no to. Anything else rolls whole.",
  },
  arrow: {
    type: "boolean",
    default: "false",
    description: "Slides an arrow in after the words, which make room for it, instead of rolling.",
  },
  duration: {
    type: "number",
    default: "0.3",
    description: "How long the roll takes, in seconds, from 0 to 5.",
  },
};

export default {
  kind: "effect",
  id: "hover-swap",
  title: "Hover Swap",
  description: "Button words that roll over to a second line on hover or focus.",
  category: "interactive-effects",
  keywords: [
    "text roll button",
    "hover text animation",
    "flip text on hover",
    "arrow button",
    "letter roll menu",
  ],
  imports: ["Button", "HoverSwap"],
  usage:
    "export function Start() {\n  return (\n    <Button>\n      <HoverSwap>Start free</HoverSwap>\n    </Button>\n  );\n}",
  notes: [
    {
      id: "what-sets-it-off",
      title: "What sets it off",
      text: 'The nearest link, button or `summary` around it, or an element with `role="button"`: the whole of it, and not only the words. Without one, the words answer for themselves. A disabled button doesn\'t roll.',
    },
    {
      id: "second-text",
      title: "A second text",
      text: "Nobody on a touch screen and nobody with a screen reader gets the words in `to`. Say the same in other words there, and put a price or a condition where everybody finds it.",
    },
    {
      id: "scripts",
      title: "Letters",
      text: "Letters are cut so that accents and emoji stay whole. Arabic, Hebrew, Thai, Chinese and Japanese roll as one, and words in Hindi and other joined scripts are never cut.",
    },
    {
      id: "one-is-enough",
      title: "Where to use it",
      text: "On the one main button of a page, or on the few large links of a menu. In a table or a toolbar it only gets in the way. The arrow is for a button, whose words stand in the middle: beside other lines the words would start further in.",
    },
  ],
  examples: ["hover-swap-main-button", "hover-swap-arrow", "hover-swap-menu", "hover-swap-icon"],
  picture: { example: "hover-swap-arrow", hover: "Read the guide" },
  exampleTitles: {
    "hover-swap-main-button": "The same words, or others",
    "hover-swap-menu": "Letter by letter",
    "hover-swap-icon": "An icon and its words",
  },
  props: [{ component: "HoverSwap", rows: hoverSwapProps, inherits: renderNote("span") }],
  variants: {
    axes: {
      direction: ["up", "down", "start", "end"],
      by: ["whole", "letter"],
      content: ["same", "other", "arrow"],
    },
    except: [
      {
        when: { by: ["letter"], content: ["other", "arrow"] },
        why: "Two different texts have no letters in common, and the arrow leaves the words in one piece.",
      },
      {
        when: { by: ["letter"], direction: ["start", "end"] },
        why: "Letters roll up or down: sideways they would run into each other.",
      },
      {
        when: { content: ["arrow"], direction: ["down", "start", "end"] },
        why: "The arrow always comes in at the end, so it has one direction.",
      },
    ],
  },
  accessibility:
    "The children are read once, as one text, and name the button. What comes in is hidden from screen readers. Keyboard focus rolls the words as hovering does. The box is as wide as the longer text from the start, so the button never changes its size under the pointer.",
  motion:
    "A short roll, all in CSS: it works before a script has loaded, and turns round where it is when the pointer leaves early. With reduced motion the words stay, and the second text isn't shown.",
  variables: [
    {
      name: "--glowyx-hover-swap-gap",
      default: ".5em",
      description: "The space between the words and the arrow.",
      part: "button>span",
    },
    {
      name: "--glowyx-hover-swap-duration",
      type: "time",
      default: "0.3s",
      description: "How long the roll takes; the duration prop comes before it.",
      part: "button>span",
    },
  ],
} as const satisfies Item;
