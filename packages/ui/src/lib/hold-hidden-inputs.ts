/**
 * Makes a part `relative` only while a control inside it has an absolute hidden input, as Base UI
 * gives a control with a `name`. With nothing to hold it, that input escapes a scrolling container
 * and the page grows to reach it.
 *
 * A part that is always `relative` would also show over a header that stays put while the page
 * scrolls, move what a caller pins inside it, and win over the caller's `sr-only`. This one does so
 * only while it has an input to hold, and loses to any position class of the caller's.
 *
 * `data-unseen` is on our own inputs, and beside that of a multiple Select, which has no name. The
 * class must not read the input's style: with `[style]` in a `:has()`, Chrome looks at everything
 * around a part again whenever any inline style on the page changes. On a phone that took so long
 * that what was dragged or counted up moved in jerks.
 * Kept free of "use client" so any module can import it.
 */
export const holdHiddenInputs =
  "[:where(&:has(input[aria-hidden][name],input[data-unseen]))]:relative";
