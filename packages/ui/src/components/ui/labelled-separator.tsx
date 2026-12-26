import { forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";

export type SeparatorLabelProps = PartProps<"span">;

/**
 * What only a button or a link of the caller's own gets: 24px to hit, the ring and an answer to the
 * pointer. A Button, which carries the class glowyx, brings all that. `:not(br)` matches them all and
 * weighs as much as one element: more than the reset in styles.css, less than any class.
 */
const pressable = [
  // The padding gives the ring room, and the margin keeps the words as far from the lines as others.
  "[:where(&:is(a,button):not(.glowyx)):not(br)]:-mx-1.5 [:where(&:is(a,button):not(.glowyx)):not(br)]:px-1.5 [:where(&:is(a,button):not(.glowyx)):not(br)]:rounded-sm",
  "[:where(&:is(a,button):not(.glowyx)):not(br)]:flex [:where(&:is(a,button):not(.glowyx)):not(br)]:min-h-6 [:where(&:is(a,button):not(.glowyx)):not(br)]:min-w-6 [:where(&:is(a,button):not(.glowyx)):not(br)]:items-center [:where(&:is(a,button):not(.glowyx)):not(br)]:justify-center [:where(&:is(a,button):not(.glowyx)):not(br)]:gap-1.5",
  "[:where(&:is(a,button):not(.glowyx)):not(br)]:transition-[color,box-shadow] [:where(&:is(a,button):not(.glowyx)):not(br)]:duration-150 motion-reduce:transition-none",
  "[:where(&:is(a,button):not(.glowyx,:disabled)):not(br)]:cursor-(--glowyx-cursor-action,pointer) [:where(&:is(a,button):not(.glowyx,:disabled):hover):not(br)]:text-foreground",
  "[:where(&:disabled:not(.glowyx)):not(br)]:cursor-(--glowyx-cursor-disabled,not-allowed) [:where(&:disabled:not(.glowyx)):not(br)]:opacity-50 forced-colors:[:where(&:disabled:not(.glowyx)):not(br)]:text-[GrayText] forced-colors:[:where(&:disabled:not(.glowyx)):not(br)]:opacity-100",
  "[:where(&:is(a,button):not(.glowyx))>:where(svg):not(br)]:size-4 [:where(&:is(a,button):not(.glowyx))>:where(svg):not(br)]:shrink-0",
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
].join(" ");

/** The words in a `Separator`. Pass `render` to make them a heading, a link or a button. */
export const SeparatorLabel = forwardRef<HTMLElement, SeparatorLabelProps>(
  function SeparatorLabel(props, ref) {
    return usePart("span", "separator-label", pressable, props, ref);
  },
);
