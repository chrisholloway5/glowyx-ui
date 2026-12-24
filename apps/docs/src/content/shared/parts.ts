import type { PropRow } from "../types.ts";

/** What the props tables of many pieces say in the same words. */

/** Where Base UI documents a part. */
export const baseUi = (part: string) => `https://base-ui.com/react/components/${part}`;

/** The elements a useRender part renders, which the note under its props table names. */
type PartElement = "button" | "div" | "figure" | "kbd" | "label" | "nav" | "ol" | "span" | "table";

/** The note under the props table of a part that takes `render`. */
export const renderNote = (element: PartElement) => ({
  text: `Also takes any ${element} attribute. More on render in`,
  label: "Base UI's useRender",
  href: "https://base-ui.com/react/utils/use-render",
});

/** The note under the one props table of a component whose parts render different elements. */
export const partsNote = {
  ...renderNote("div"),
  text: "Every part also takes render, className and any attribute of its element. More on render in",
};

/** The note under the table of a part that wraps one of Base UI's, which its page documents. */
export const everyPropOf = (part: string, label: string) => ({
  text: "Also takes every prop of",
  label,
  href: baseUi(part),
});

/** The row of `render`. */
export const renderRow: PropRow = {
  type: "ReactElement | ((props, state) => ReactElement)",
  description:
    "Renders the part as another element or component, keeping its behaviour and styles.",
};

/** The row of `className`. */
export const classNameRow: PropRow = {
  type: "string",
  description: "Classes added after the component's own, so yours win.",
};
