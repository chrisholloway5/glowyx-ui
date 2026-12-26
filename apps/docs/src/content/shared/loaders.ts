import type { LoaderOwnProps } from "glowyx-ui";
import type { Note } from "../item.ts";
import type { PropDocs } from "../types.ts";

/** What the entries of the loaders say in the same words. */

/** The rows of the props that all of them have. Their sizes differ, so each has a row of its own for that. */
export const loaderRows: Omit<PropDocs<LoaderOwnProps>, "size"> = {
  label: {
    type: "string",
    default: '"Loading"',
    description: "What it is doing. Screen readers say it, and nobody sees it.",
  },
  delay: {
    type: "number",
    default: "0",
    description:
      "Milliseconds before it shows, so that a quick answer never flashes a loader. Its room is there from the start.",
  },
  decorative: {
    type: "boolean",
    default: "false",
    description:
      "Leaves out the status region and its text. For a loader beside words that say it already, or inside something with aria-busy.",
  },
};

/** The first half of what each says on accessibility. */
export const loaderStatus =
  "It has role status with the label as hidden text, and the shapes are hidden from screen readers. With several on one page, name one and make the others decorative, or each of them is read.";

export const loaderColour: Note = {
  id: "colour",
  title: "Its colour",
  text: "It has the colour of the text around it, in light and dark and on a filled button. Give it another with a class.",
};
