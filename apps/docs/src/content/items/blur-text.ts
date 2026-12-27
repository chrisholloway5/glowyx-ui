import type { BlurTextOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const blurTextProps: PropDocs<BlurTextOwnProps> = {
  children: {
    type: "string | number | (string | number)[]",
    description:
      "The text to reveal: a string, a number, or a mix such as Hello {name}. No elements.",
  },
  order: {
    type: '"start" | "center" | "end" | "edges" | "scattered"',
    default: '"start"',
    description:
      "Which words come first: those at the start, in the middle, at the end or at both ends, or in a scattered order.",
  },
  colors: {
    type: "readonly string[]",
    default: "the theme's coral and cobalt glows",
    description:
      "The colours the light splits into while it is out of focus: left, then right. One colour serves for both. The default cobalt is slightly deepened.",
  },
  softness: {
    type: "number",
    default: "0.1",
    description: "How far out of focus a word starts, as a share of the font size, from 0 to 0.5.",
  },
  duration: {
    type: "number",
    default: "0.8",
    description: "Seconds each word takes to come into focus.",
  },
  stagger: {
    type: "number",
    default: "0.08, less in long text",
    description:
      "Seconds between one word and the next. 0 brings the whole text into focus at once. By default the last word starts within half a second.",
  },
  delay: {
    type: "number",
    default: "0",
    description: "Seconds to wait before the first word.",
  },
  replay: {
    type: "boolean",
    default: "false",
    description: "Plays it again each time the text comes back into view.",
  },
};

export default {
  kind: "effect",
  id: "blur-text",
  title: "Blur Text",
  description: "Text that comes into focus word by word, as its colours of light draw together.",
  category: "text-effects",
  keywords: ["blur", "focus", "text reveal", "headline animation", "fade in text", "hero", "quote"],
  imports: ["BlurText"],
  usage:
    "export function Headline() {\n  return (\n    <h1>\n      <BlurText>Every word finds its edge</BlurText>\n    </h1>\n  );\n}",
  notes: [
    {
      id: "play-again",
      title: "Playing it again",
      text: "It plays once. Give it a new `key` to play it again on demand, or set `replay` to play it each time it comes back into view. When you raise `duration` or `delay`, keep the whole under five seconds: what moves for longer needs a way to stop it.",
    },
    {
      id: "order",
      title: "Where it begins",
      text: "With `order`, a line can come into focus from its middle outwards, or from both ends. The order goes through the whole text, not through each line. `end` and `scattered` keep people waiting for the sense: use them for a few words.",
      code: '<BlurText order="center">Every word finds its edge</BlurText>',
    },
    {
      id: "size",
      title: "Size",
      text: "Use it at 28 px and up. Below 20 px the two lights overlap and look like bad printing: light a paragraph up with Split Text by word.",
    },
  ],
  examples: ["blur-text-hero-line", "blur-text-all-at-once"],
  picture: { during: 620 },
  props: [{ component: "BlurText", rows: blurTextProps, inherits: renderNote("span") }],
  // Its props set colours, softness, order and pace while it arrives. Once it has, it is plain text.
  variants: null,
  accessibility:
    "Screen readers get the whole text once, as ordinary words, and people can select and copy it. Each word is soft for about a third of a second.",
  motion:
    "Plays once, when it is first seen, and ends within about 1.3 seconds. It starts without JavaScript. Blurring costs more than fading, so use it for a line or two, not a page. People who ask for reduced motion see sharp text at once.",
} as const satisfies Item;
