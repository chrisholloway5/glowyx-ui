import type { TypewriterOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const typewriterProps: PropDocs<TypewriterOwnProps> = {
  text: {
    type: "string | readonly string[]",
    description: "The text to type. With several, each is typed, held and erased before the next.",
  },
  speed: {
    type: "number",
    default: "1",
    description:
      "Typing speed: 2 is twice as fast, and 0 or less holds still, as paused does. At 1 it types 24 letters a second, and faster in long texts, so that none takes more than 3 seconds.",
  },
  interval: {
    type: "number",
    default: "2",
    description: "Seconds each text stays before it is erased. Only for several texts.",
  },
  loop: {
    type: "boolean",
    default: "true",
    description:
      "Start again after the last text. With false it stops there and leaves it on the page.",
  },
  caret: {
    type: "boolean",
    default: "true",
    description: "Show the caret.",
  },
  colors: {
    type: "readonly string[]",
    default: "the theme's coral and cobalt",
    description:
      "Two lights: the caret with the letters it has just typed, and the one they cool from. Check that the second is readable on your background.",
  },
  delay: {
    type: "number",
    default: "0",
    description: "Seconds to wait before the first text.",
  },
  replay: {
    type: "boolean",
    default: "false",
    description:
      "Type the text again each time it comes back into view. Only for one text: several already repeat.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description: "Show the current text whole and stay on it until it is false again.",
  },
  label: {
    type: "string",
    description: "What screen readers read instead of the texts joined with commas.",
  },
};

export default {
  kind: "effect",
  id: "typewriter",
  title: "Typewriter",
  description: "Text that types itself, each letter still lit as it lands.",
  category: "text-effects",
  keywords: ["typing", "typed text", "type animation", "text animation", "caret", "hero headline"],
  imports: ["Typewriter"],
  usage:
    'export function Headline() {\n  return (\n    <h1>\n      <Typewriter text="Light that moves, then holds still." />\n    </h1>\n  );\n}',
  notes: [
    {
      id: "play-again",
      title: "Playing it again",
      text: "One text plays once. Give the component a new `key` to play it again on demand, or set `replay` to play it each time it comes back into view. When you raise `delay` or lower `speed`, keep the whole under five seconds: what moves for longer needs a way to stop it.",
    },
    {
      id: "room",
      title: "The room a cycle keeps",
      text: "Several texts keep the width of the widest, so nothing beside them moves. After a short text that leaves a gap: put them at the end of a line. In a centred headline each text still follows the sentence. Where they have a line to themselves, `text-center` in `className` puts each one in the middle.",
    },
  ],
  examples: ["typewriter-headline", "typewriter-several-texts"],
  props: [{ component: "Typewriter", rows: typewriterProps, inherits: renderNote("span") }],
  // Its props choose words, pace and colours, and once it has typed there is only plain text to see.
  variants: null,
  accessibility:
    "Screen readers get the whole text at once, or your `label`, and are not interrupted while it types. If you pass several texts, give people a button that sets `paused`, and don't put them inside a link or a button: its name would not match the words on screen.",
  motion:
    "With reduced motion, the text is simply there. A cycle shows only its first text, so make sure that one stands on its own; with `loop={false}` the last one is shown. `paused` shows the current text whole. Off screen and in a hidden tab, a cycle waits.",
  size: {
    limit: 3000,
    why: "It plans the turn of every letter and types, holds and erases in CSS alone, so that the text is there before the script and nothing beside it moves. That takes three sets of keyframes, and rules for a pause, reduced motion, paper and forced colours.",
  },
  variables: [
    {
      name: "--glowyx-typewriter-caret-width",
      default: "max(2px, .07em)",
      description: "How thick the caret is.",
      part: ">span",
    },
  ],
} as const satisfies Item;
