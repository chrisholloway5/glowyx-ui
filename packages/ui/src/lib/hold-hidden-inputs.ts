/**
 * Makes a part `relative` only while a control inside it has an absolute hidden input, as Base UI
 * gives a control with a `name`. With nothing to hold it, that input escapes a scrolling container
 * and the page grows to reach it.
 *
 * A part that is always `relative` would also show over a header that stays put while the page
 * scrolls, move what a caller pins inside it, and win over the caller's `sr-only`. This one does so
 * only while it has an input to hold, and loses to any position class of the caller's.
 *
 * The input's style is what counts, because a multiple Select puts its `name` on other inputs.
 * `[name]` is there for Safari, which doesn't notice when a style changes later.
 * Kept free of "use client" so any module can import it.
 */
export const holdHiddenInputs =
  "[:where(&:has(input[aria-hidden]:is([name],[style*=absolute])))]:relative";
