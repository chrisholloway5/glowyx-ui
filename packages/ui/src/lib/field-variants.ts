/**
 * The looks a control a person types or picks in can have. The box, sizes and states are in
 * field-styles; these classes only change what the box looks like at rest.
 * Kept free of "use client" so any module can import it. What sets a look for everything inside a
 * part of the page is in field-variant-provider.
 */

/** `outline` has a border, `soft` a quiet fill, and `plain` neither until it has the focus. */
export type FieldVariant = "soft" | "outline" | "plain";

/** `page` is for where nobody asked for a look: an outline, or what a `fields-…` class of the page says. */
export type FieldLook = FieldVariant | "page";

// The edge is a variable, so that the border of a state (focus, invalid, disabled) wins without a
// rule of its own. Forced colours draw a transparent border in full, so all three have one there.
const quietEdge = [
  "border-(color:--field-edge) shadow-none [--field-edge:transparent]",
  // Select and Combobox: their list has the focus while it is open.
  "data-popup-open:[--field-edge:var(--input)]",
];

// A look that somebody asked for wins over a `fields-…` class of the page, so it takes back what that says.
const ownShape = "[--glowyx-fields-corner:initial] [--glowyx-fields-pad:initial]";

/** Add these after `fieldClasses.box`, `states` or `frameStates`: they take the place of its border and shadow. */
export const fieldVariants: Record<FieldLook, string> = {
  page: "",
  outline: [
    ownShape,
    "[--glowyx-fields-line:initial] [--glowyx-fields-line-hover:initial] [--glowyx-fields-line-below:initial] [--glowyx-fields-line-area:initial]",
    "[--glowyx-fields-fill:initial] [--glowyx-fields-shadow:initial]",
  ].join(" "),
  soft: [
    ownShape,
    ...quietEdge,
    // WCAG 1.4.11 asks for 3:1 on what marks a control. The fill has far less, so a line below it
    // does that, a little stronger than --input, which has 3:1 on the page but not on the fill.
    "border-b-[color-mix(in_oklab,var(--input)_90%,var(--foreground))] [--field-bg:var(--muted)]",
    "hover:[--field-edge:var(--input)] disabled:[--field-edge:transparent]",
    "data-disabled:[--field-edge:transparent] has-[input:disabled]:[--field-edge:transparent]",
    // The fill is the one that read-only has in the other looks, so here the edge says it.
    "[&[readonly]]:border-dashed [&[readonly]]:[--field-edge:var(--input)]",
    "data-readonly:border-dashed data-readonly:[--field-edge:var(--input)]",
    // What stands on the fill and is muted itself, a chip or the hover of a small button, goes a
    // step further.
    "[--chip-bg:color-mix(in_oklab,var(--muted)_90%,var(--foreground))]",
    "[--field-hover:color-mix(in_oklab,var(--muted)_90%,var(--foreground))]",
  ].join(" "),
  plain: [
    ownShape,
    ...quietEdge,
    "[--field-bg:transparent]",
    "focus-within:[--field-bg:var(--background)]",
  ].join(" "),
};
