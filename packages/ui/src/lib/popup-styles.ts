/**
 * Classes for the list popups (Select, Combobox), by part.
 * Kept free of "use client" so any module can import it.
 */

/** The shadow popups and dialogs share, written once. */
const shadow =
  "shadow-[0_12px_32px_color-mix(in_oklch,var(--foreground)_20%,transparent)] dark:shadow-[0_12px_32px_oklch(0_0_0/0.5)]";

const motion = [
  "origin-(--transform-origin) transition-[opacity,scale] duration-150 ease-out motion-reduce:transition-none",
  "data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
].join(" ");

export const popupClasses = {
  positioner: "z-50 outline-hidden",
  shadow,
  /** The fade and scale from 95% every popup shares, from its own anchor point. */
  motion,
  surface: [
    "rounded-lg border border-border bg-popover p-1 text-popover-foreground outline-hidden",
    shadow,
    motion,
  ].join(" "),
  item: [
    "relative flex cursor-default select-none items-center gap-2 rounded-sm py-1.5 pr-8 pl-2 text-sm outline-hidden",
    "data-highlighted:bg-muted data-disabled:pointer-events-none data-disabled:opacity-50",
  ].join(" "),
  itemIndicator: "absolute right-2 flex size-4 items-center justify-center",
  groupLabel: "px-2 py-1.5 font-medium text-muted-foreground text-xs",
  separator: "-mx-1 my-1 h-px bg-border",
};
