import type { AnimatedUnderlineOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const animatedUnderlineProps: PropDocs<AnimatedUnderlineOwnProps> = {
  variant: {
    type: '"draw" | "center" | "through" | "retreat" | "lift" | "wave" | "fill"',
    default: '"draw"',
    description:
      "What the line does. draw grows from the start, center from the middle, through runs in at the start and out at the end, and wave swims up. The other three have a line at rest too: retreat leaves and comes back, lift gets thicker, fill rises to a soft background.",
  },
  thickness: {
    type: '"thin" | "medium" | "thick"',
    default: '"thin"',
    description: "1, 2 or 4 px, and more under large type.",
  },
  active: {
    type: "boolean",
    default: "false",
    description: "Holds the line as it is while hovered, for the page that people are on.",
  },
  color: {
    type: "string",
    default: "the text's colour",
    description: "The line's colour. fill thins it for its background.",
  },
  duration: {
    type: "number",
    default: "0.3",
    description: "Seconds that the line takes, from 0 to 5.",
  },
};

export default {
  kind: "effect",
  id: "animated-underline",
  title: "Animated Underline",
  description: "Link underlines that draw, slide or fill on hover and keyboard focus.",
  category: "text-effects",
  keywords: [
    "link underline",
    "hover underline",
    "underline animation",
    "link hover",
    "wavy underline",
    "nav link",
  ],
  imports: ["AnimatedUnderline"],
  usage:
    'export function Menu() {\n  return (\n    <a href="/menu" style={{ textDecoration: "none" }}>\n      <AnimatedUnderline>Tonight\'s menu</AnimatedUnderline>\n    </a>\n  );\n}',
  notes: [
    {
      id: "place",
      title: "In a link, or as the link",
      text: 'Put it around the words inside a link or button: it moves while any part of that is hovered, its padding too. Or let it be the link itself with `render={<a href="/menu" />}`. A link on two lines gets both underlined, one after the other. For that it has to stand in running text: straight inside a flex or grid container it is one box, with one line under the last row, so put a `span` between them. Without Tailwind, take the link\'s own underline away, as in the code above.',
    },
    {
      id: "in-text",
      title: "In running text",
      text: "draw, center, through and wave show nothing at rest. That is fine in a menu, where everything is a link. In a paragraph a link has to be told from the words around it without its colour, so take retreat, lift or fill there.",
    },
    {
      id: "current",
      title: "The page people are on",
      text: '`active` holds the line. It says nothing to a screen reader, so give the link `aria-current="page"` as well.',
    },
  ],
  examples: [
    "animated-underline-menu",
    "animated-underline-in-a-paragraph",
    "animated-underline-large",
    "animated-underline-all",
  ],
  exampleTitles: {
    "animated-underline-menu": "A menu with the current page held",
    "animated-underline-in-a-paragraph": "In a paragraph",
    "animated-underline-large": "Large links",
    "animated-underline-all": "All seven",
  },
  props: [
    {
      component: "AnimatedUnderline",
      rows: animatedUnderlineProps,
      inherits: renderNote("span"),
    },
  ],
  panel: {
    controls: { AnimatedUnderline: { duration: { range: [0, 2, 0.05] } } },
  },
  variants: {
    axes: {
      variant: ["draw", "center", "through", "retreat", "lift", "wave", "fill"],
      thickness: ["thin", "medium", "thick"],
      active: [false, true],
    },
  },
  accessibility:
    "The keyboard's focus moves the line as a pointer does, beside the focus ring and never in its place. The words stay one text, and the link's name is theirs. A tap leaves nothing behind on a touch screen. In forced colours, and on paper where the line has to be seen, a plain underline takes its place.",
  motion:
    "The line grows or slides as a background, and nothing is laid out again. When the pointer leaves on the way, it turns round where it is. With reduced motion it is there at once.",
  variables: [
    {
      name: "--glowyx-animated-underline-line",
      default: "max(1px, 0.035em)",
      description: 'How thick the line is. `"lift"` adds 1px to it.',
      part: ">span",
    },
    {
      name: "--glowyx-animated-underline-offset",
      default: ".04em",
      description: 'The space between the words and the line. A `"wave"` keeps its own.',
      part: ">span",
    },
    {
      name: "--glowyx-animated-underline-duration",
      type: "time",
      default: "0.3s",
      description: "How long the line takes; the duration prop comes before it.",
      part: ">span",
    },
  ],
} as const satisfies Item;
