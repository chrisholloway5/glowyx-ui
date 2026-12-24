import type { IllustrationOwnProps } from "glowyx-ui";
import type { PropDocs } from "../types.ts";

/** What the entries of the sets of finished illustrations say in the same words. */

/** The props every picture passes to its frame. */
export const illustrationRows: PropDocs<IllustrationOwnProps> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "96, 160 or 240px wide, and never wider than its parent. The small one leaves out the fine lines.",
  },
  tone: {
    type: '"primary" | "neutral" | "warm"',
    default: '"primary"',
    description: "The colour of the accent and of the light behind the picture.",
  },
  label: {
    type: "string",
    description:
      "What the picture shows, for one that stands alone. Without it, screen readers pass over the picture.",
  },
  animated: {
    type: "boolean",
    default: "false",
    description: "Moves a few parts into place once, as the picture appears.",
  },
};

/** The note under the props table. */
export const pictureNote = {
  text: "Also takes className, a ref and any attribute of an svg, but no children. All of them on",
  label: "MDN",
  href: "https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/svg",
};

/** What happens to the pictures on a page that reads from right to left. */
export const directionNote = {
  id: "right-to-left",
  title: "From right to left",
  text: "The pictures stay as they are drawn, because a mirrored tick or gauge would be wrong.",
} as const;
