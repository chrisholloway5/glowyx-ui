import type { RotatingTextOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rotatingTextProps: PropDocs<RotatingTextOwnProps> = {
  words: {
    type: "readonly string[]",
    description: "The words to show in turn. Short phrases work too.",
  },
  interval: {
    type: "number",
    default: "2",
    description:
      "Seconds each word stays before the next change begins. A change takes 0.56 seconds.",
  },
  loop: {
    type: "boolean",
    default: "true",
    description: "Starts again after the last word. Set it to false to stop there.",
  },
  colors: {
    type: "readonly string[]",
    default: "the theme's coral and cobalt",
    description: "Two lights: the beam that crosses, and the one the new word cools from.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description:
      "Stays on the current word until it is false again. A change that has begun is finished first.",
  },
  label: {
    type: "string",
    description: "What screen readers read instead of the words joined with commas.",
  },
};

export default {
  kind: "effect",
  id: "rotating-text",
  title: "Rotating Text",
  description: "One word at a time in the same place, for the end of a headline.",
  category: "text-effects",
  keywords: [
    "word rotator",
    "changing words",
    "text rotate",
    "word swap",
    "flip words",
    "animated headline",
    "hero",
  ],
  imports: ["RotatingText"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage:
    'export function Headline() {\n  const [paused, setPaused] = useState(false);\n\n  return (\n    <>\n      <h1>\n        Build something <RotatingText words={["brilliant", "fast", "yours"]} paused={paused} />\n      </h1>\n      <button type="button" onClick={() => setPaused(!paused)}>\n        {paused ? "Resume motion" : "Pause motion"}\n      </button>\n    </>\n  );\n}',
  clientUsage: true,
  notes: [
    {
      id: "room",
      title: "The room it keeps",
      text: "Rotating Text is always as wide as its longest word, so nothing beside it moves. After a short word that leaves a gap: put it at the end of a line. In a centred headline the word still follows the sentence. Where it has a line to itself, `text-center` in `className` puts each word in the middle.",
    },
  ],
  examples: ["rotating-text-headline-ending", "rotating-text-last-word-stays"],
  props: [{ component: "RotatingText", rows: rotatingTextProps, inherits: renderNote("span") }],
  // Its props say which words, how long and in which light, so there are no looks to list.
  variants: null,
  accessibility:
    "Screen readers get all the words at once, joined with commas, or your label. Give people a button that sets paused. Don't put it inside a link or a button: its name would not match the word on screen.",
  motion:
    "It stops off screen and when paused is set. A pause always ends on a whole word. With reduced motion, only the first word is shown, so choose one that finishes the sentence; with loop set to false it is the last.",
  exceptions: [
    {
      check: "large-text",
      example: "rotating-text-headline-ending",
      why: "In the middle of a change each of the two words is cut off where the other one begins.",
    },
    ...(["narrow", "rtl", "large-text"] as const).map((check) => ({
      check,
      example: "rotating-text-last-word-stays",
      why: "In the middle of a change each of the two words is cut off where the other one begins.",
    })),
  ],
} as const satisfies Item;
