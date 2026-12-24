import type { PropRow } from "../types.ts";

/** What the pages of Accordion and Collapsible say in the same words. */

/** The className of AccordionContent and of CollapsibleContent. */
export const panelClassNameRow: PropRow = {
  type: "string | (state) => string",
  description:
    "Classes for the panel. Its children sit in an element of ours inside it, so classes that lay them out, such as flex and gap-4, go on an element of your own around them.",
};
