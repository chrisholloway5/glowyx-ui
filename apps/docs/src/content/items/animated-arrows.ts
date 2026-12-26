import type { AnimatedArrowIconProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

/** The props an arrow has beside those of every svg. */
type Own = Pick<
  AnimatedArrowIconProps,
  | "size"
  | "weight"
  | "trigger"
  | "repeat"
  | "rest"
  | "speed"
  | "playKey"
  | "actionsRef"
  | "label"
  | "mirror"
>;

const rows: PropDocs<Own> = {
  size: stateIconRows.size,
  weight: stateIconRows.weight,
  trigger: {
    type: '"hover" | "view" | "none"',
    default: '"hover"',
    description:
      "What plays it: a pointer or the keyboard's focus on the link or button around it, coming on screen for the first time, or only playKey and actionsRef.",
  },
  repeat: {
    type: 'number | "infinite"',
    default: "1",
    description:
      "How many times it plays in a row. infinite goes on while the pointer or the focus stays.",
  },
  rest: { type: "number", default: "0.6", description: "Seconds between two repetitions." },
  speed: {
    type: "number",
    default: "1",
    description: "2 plays twice as fast. 0 plays nothing.",
  },
  playKey: {
    type: "unknown",
    description: "Plays the icon each time this value changes. Not when the page opens.",
  },
  actionsRef: {
    type: "Ref<{ play: () => void; stop: () => void }>",
    description: "Receives two functions to play the icon from your own code.",
  },
  label: stateIconRows.label,
  mirror: {
    type: "boolean",
    default: "true for those that point along the text",
    description:
      "Turns the icon round in right-to-left text. Pass false to an arrow that means a real direction, such as on a map.",
  },
};

export default {
  kind: "icon",
  id: "animated-arrows",
  title: "Animated Arrows",
  description: "Arrows and chevrons that lean the way they point.",
  category: "icons",
  keywords: ["arrow", "chevron", "next", "previous", "external link", "enter key", "sort", "swap"],
  imports: ["AnimatedArrowRightIcon", "Button"],
  usage:
    "export function Next() {\n  return (\n    <Button>\n      Next <AnimatedArrowRightIcon />\n    </Button>\n  );\n}",
  examples: [
    "animated-arrows-basic",
    "animated-arrows-link",
    "animated-arrows-pager",
    "animated-arrows-right-to-left",
  ],
  exampleTitles: {
    "animated-arrows-basic": "All twelve",
    "animated-arrows-link": "After a link's text",
    "animated-arrows-pager": "Previous and next",
    "animated-arrows-right-to-left": "In right-to-left text",
  },
  notes: [
    {
      id: "what-plays-it",
      title: "What plays it",
      text: "The link, the button or the menu item around the icon, so it leans wherever the pointer is on that, and when the keyboard's focus gets there. For another box, such as a card, set `data-icon-trigger` on it.",
      code: "<article data-icon-trigger>\n  <h3>Release notes</h3>\n  <AnimatedArrowRightIcon />\n</article>",
    },
    {
      id: "right-to-left",
      title: "Right to left",
      text: "The horizontal arrows, the right chevron, the enter key, the external link and the arrow up and out turn round in right-to-left text, and so does their movement. So write the icon for left-to-right text: `AnimatedArrowRightIcon` means onwards. For a real direction, such as on a map or a slider, pass `mirror={false}`.",
      code: '<AnimatedArrowRightIcon mirror={false} label="East" />',
    },
  ],
  // They all take the same.
  props: [{ component: "AnimatedArrowRightIcon", rows, inherits: svgNote }],
  variants: {
    axes: {
      icon: [
        "ArrowRight",
        "ArrowLeft",
        "ArrowUp",
        "ArrowDown",
        "ArrowUpRight",
        "ExternalLink",
        "CornerDownLeft",
        "ChevronRight",
        "ChevronDown",
        "ChevronsUpDown",
        "ArrowLeftRight",
        "ArrowUpDown",
      ],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
    },
  },
  accessibility:
    "Hidden from screen readers, since the text or the button's name beside it says where it leads. A button with an arrow alone needs an aria-label. Give the icon a label only where it stands alone and means something.",
  motion:
    "Out and back in half a second, strongest at the start. The shaft stretches while the head moves, so the arrow stays joined to its place. All of it happens inside the icon's own box: the text beside it never shifts. With reduced motion the icon stands still.",
} as const satisfies Item;
