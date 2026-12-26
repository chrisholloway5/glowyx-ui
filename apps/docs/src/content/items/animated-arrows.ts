import type { AnimatedIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { animatedIconRows } from "../shared/animated-icon-family.ts";
import { svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

// No arrow has a closed shape to tint.
const { look, ...shared } = animatedIconRows;

const rows: PropDocs<Omit<AnimatedIconOwnProps, "parts" | "look">> = {
  ...shared,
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
