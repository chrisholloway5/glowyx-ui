import type { ScrambleTextOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const scrambleTextProps: PropDocs<ScrambleTextOwnProps> = {
  children: {
    type: "string | number | readonly (string | number)[]",
    description:
      "The text to resolve: a string, a number, or a mix such as Hello {name}. No elements.",
  },
  trigger: {
    type: '"view" | "hover" | "both"',
    default: '"view"',
    description:
      "view plays it once it is seen. hover plays it each time the link or button around the text is hovered or gets keyboard focus, or the text itself when there is none. both does the two.",
  },
  characters: {
    type: "string",
    default: "+ × −, and · : for narrow letters",
    description:
      'Characters to draw the noise from, such as "01". A run that can\'t be cut into letters and may wrap, such as a line of Thai, shows rows of + and − instead, and resolves as one piece. So does each word of a text that runs both ways, such as Hebrew with an English name.',
  },
  colors: {
    type: "readonly string[]",
    default: "the theme's coral and cobalt",
    description:
      "Two lights: the noise as it resolves, and the one a letter cools from. With one, both have it; more are ignored.",
  },
  duration: {
    type: "number",
    default: "0.18",
    description: "Seconds each letter flickers before it resolves.",
  },
  stagger: {
    type: "number",
    default: "0.022, or 0.008 on hover, less in a long text",
    description:
      "Seconds between one letter and the next. 0 resolves the whole text at about the same time.",
  },
  delay: {
    type: "number",
    default: "0",
    description: "Seconds to wait before the first letter.",
  },
  replay: {
    type: "boolean",
    default: "false",
    description:
      "Plays it again each time the text comes back into view. It changes nothing about hovering.",
  },
};

export default {
  kind: "effect",
  id: "scramble-text",
  title: "Scramble Text",
  description: "Text that comes through as static and resolves into words.",
  category: "text-effects",
  keywords: ["decode", "decrypt", "glitch", "text reveal", "headline animation", "status", "hero"],
  imports: ["ScrambleText"],
  usage:
    "export function Headline() {\n  return (\n    <h1>\n      <ScrambleText>Clear signal, out of the static</ScrambleText>\n    </h1>\n  );\n}",
  notes: [
    {
      id: "play-again",
      title: "Playing it again",
      text: "It plays once, and again when its text changes. Give it a new `key` to play it again on demand, or set `replay` to play it each time it comes back into view. When you raise `duration` or `delay`, keep the whole under five seconds: what moves for longer needs a way to stop it.",
    },
    {
      id: "hover",
      title: "Links and buttons",
      text: "With `trigger=\"hover\"` the text is plain until somebody points at the link or button around it, or reaches it with the Tab key. The run is short, because they are about to press: a label of ten letters is whole again within 0.3 seconds. A letter goes only when its turn comes, no letter moves, and a new run starts once a second at most. A tap on a touch screen doesn't start it, and a disabled button doesn't either.",
      code: '<a href="/work">\n  <ScrambleText trigger="hover">Work</ScrambleText>\n</a>',
    },
    {
      id: "length",
      title: "Length",
      text: "Use it for a headline or a short status, not for paragraphs: it is the most expensive of the text effects.",
    },
    {
      id: "ground",
      title: "On a coloured ground",
      text: "The default colours vanish on a primary button. Give it colours that show there: `<ScrambleText colors={[\"var(--primary-foreground)\"]}>`. Don't use `currentColor`: each mark would take the colour of its letter, which is hidden. And don't put Scramble Text inside Gradient Text or other text that is filled by its background: the letters would show before they resolve.",
    },
    {
      id: "keep-all",
      title: "Korean in Firefox",
      text: "On a page with `word-break: keep-all`, Firefox still breaks a line of Scramble Text inside a Korean, Japanese or Chinese word. Where that matters, put `white-space: nowrap` on a text that fits on one line, which Firefox does keep to.",
    },
    {
      id: "status",
      title: "A status that changes",
      text: 'New text isn\'t announced by itself. When people need to hear it, put `role="status"` on the element around it. Give that element a fixed width if something stands beside it, because another word is wider or narrower.',
    },
  ],
  examples: [
    "scramble-text-headline",
    "scramble-text-changing-status",
    "scramble-text-menu",
    "scramble-text-button",
  ],
  exampleTitles: {
    "scramble-text-menu": "A menu that plays on hover",
    "scramble-text-button": "Buttons",
  },
  props: [{ component: "ScrambleText", rows: scrambleTextProps, inherits: renderNote("span") }],
  // Its props take any characters, colours and pace, and before and after it plays it is plain text.
  variants: null,
  size: {
    limit: 3500,
    why: "It plays as it is seen and, at another pace, for the link or button around it. Firefox has to be told where a line of Japanese, Chinese or Korean may break between letters that carry marks, and Safari where a Russian or Polish word may break after its hyphen. A line of Thai, whose words only the browser knows, needs marks that follow it from line to line.",
  },
  accessibility:
    "Screen readers get the real text and never the noise, and people can select and copy it. The name of a link or button stays the same while it plays. No letter flashes more than twice in a run.",
  motion:
    "It plays once, when it is first seen, and a line takes about a second and a half. It starts without JavaScript. On hover it takes about half a second, which needs JavaScript. With reduced motion, the text is simply there.",
} as const satisfies Item;
