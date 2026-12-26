import type { SplitTextOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const splitTextProps: PropDocs<SplitTextOwnProps> = {
  children: {
    type: "string | number | (string | number)[]",
    description:
      "The text to reveal: a string, a number, or a mix such as Hello {name}. No elements.",
  },
  by: {
    type: '"letter" | "word"',
    default: '"letter"',
    description:
      "What lights up one after another. Words suit a sentence, and any text of more than about 60 letters.",
  },
  order: {
    type: '"start" | "center" | "end" | "edges" | "scattered"',
    default: '"start"',
    description:
      "Which letters or words come first: those at the start, in the middle, at the end or at both ends, or in a scattered order.",
  },
  colors: {
    type: "readonly string[]",
    default: "the theme's coral and cobalt glows",
    description:
      "The light at the leading edge, then the light it cools through on its way to the text colour. One colour serves for both. The default cobalt is slightly deepened.",
  },
  duration: {
    type: "number",
    default: "0.8",
    description: "Seconds each letter or word takes to cool to the text colour.",
  },
  stagger: {
    type: "number",
    default: "0.03 for letters, 0.08 for words, less in long text",
    description:
      "Seconds between one letter or word and the next. By default the last one starts within half a second.",
  },
  delay: {
    type: "number",
    default: "0",
    description: "Seconds to wait before the first one.",
  },
  replay: {
    type: "boolean",
    default: "false",
    description: "Plays it again each time the text comes back into view.",
  },
};

export default {
  kind: "effect",
  id: "split-text",
  title: "Split Text",
  description: "Text that arrives as light, letter by letter, and cools into its own colour.",
  category: "text-effects",
  keywords: [
    "text reveal",
    "letter animation",
    "headline animation",
    "staggered text",
    "word by word",
    "hero",
    "scroll reveal",
  ],
  imports: ["SplitText"],
  usage:
    "export function Headline() {\n  return (\n    <h1>\n      <SplitText>Light that moves</SplitText>\n    </h1>\n  );\n}",
  notes: [
    {
      id: "play-again",
      title: "Playing it again",
      text: "It plays once. Give it a new `key` to play it again on demand, or set `replay` to play it each time it comes back into view. When you raise `duration` or `delay`, keep the whole under five seconds: what moves for longer needs a way to stop it.",
    },
    {
      id: "order",
      title: "Where it begins",
      text: 'With `order`, light can open from the middle of a word like a lamp, close in from both ends, run backwards or come up here and there. That suits one word or a short line. In text over several lines, add `by="word"`, because the order goes through the whole text and not through each line. `end` and `scattered` keep people waiting for the sense: use them for a word or two.',
      code: '<SplitText order="center">Daybreak</SplitText>',
    },
    {
      id: "links",
      title: "Links and other elements",
      text: "It takes text alone, because an element can't be cut into letters. Put a link or a Gradient Text beside it, and use `delay` to bring the next part in after it. To reveal the words of a link, put Split Text directly inside the link, or make it the link itself with `render`: the underline is kept either way. Give the underline a solid colour, because a see-through one comes out stronger under the spaces than under the words.",
    },
  ],
  examples: ["split-text-headline", "split-text-on-scroll", "split-text-orders"],
  exampleTitles: { "split-text-orders": "Where the light begins" },
  picture: { during: 560 },
  props: [{ component: "SplitText", rows: splitTextProps, inherits: renderNote("span") }],
  variants: {
    axes: {
      by: ["letter", "word"],
      order: ["start", "center", "end", "edges", "scattered"],
    },
  },
  accessibility:
    "Screen readers get the whole text once, as ordinary words, and people can select and copy it. Right-to-left and joined scripts light up word by word. Each letter is coral for about a fifth of a second, which is faint on a light page. From then on the default colours keep their contrast in light and dark mode. Check your own.",
  motion:
    "Plays once, when it is first seen, and ends within about 1.3 seconds however long the text is. It starts without JavaScript. People who ask for reduced motion see the finished text at once.",
} as const satisfies Item;
