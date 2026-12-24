import type { StateIconOwnProps } from "glowyx-ui";
import type { PropDocs, PropRow } from "../types.ts";

/** What the entries of the icons that turn from one state into another say in the same words. */

/** The rows of the props that all of them have, but for `on`, whose two states each names itself. */
export const stateIconRows: Omit<PropDocs<StateIconOwnProps>, "on"> = {
  size: {
    type: '"sm" | "md" | "lg" | number',
    default: '"md", or the size a Button gives',
    description:
      "16, 20 or 24px, or a number of px, all of which grow with the text. Left out, a Button or a Toggle around it sets the size, as it does for every icon.",
  },
  weight: {
    type: '"light" | "regular" | "bold"',
    default: '"regular"',
    description: "The width of the lines: 1.5, 2 or 2.5 units on the grid of 24.",
  },
  label: {
    type: "string",
    description:
      "The icon's name, for one that stands alone and says something. Without it, screen readers pass over the icon.",
  },
};

/** The row of `on`, with what the icon shows when it is on. */
export const onRow = (shows: string): PropRow => ({
  type: "boolean",
  default: "follows the button around it",
  description: `${shows} Left out, the icon is on while the nearest button or link around it has aria-expanded, aria-pressed or aria-checked set to true.`,
});

/** The note under the props table. */
export const svgNote = {
  text: "Also takes className, a ref and any attribute of an svg, but no children. All of them on",
  label: "MDN",
  href: "https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/svg",
};
