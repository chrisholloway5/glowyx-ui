/**
 * Classes the popups and dialogs share, by part.
 * Kept free of "use client" so any module can import it.
 */

/**
 * The shadow popups and dialogs share, written once. The fallback is the light value: a copied
 * component may be in a project without our tokens. The `shadow:` hint tells `cn` that this is a
 * shadow, so a user's own `shadow-none` replaces it.
 */
const shadow =
  "shadow-[shadow:var(--popup-shadow,0_12px_32px_color-mix(in_oklch,var(--foreground)_20%,transparent))]";

const motion = [
  "origin-(--transform-origin) transition-[opacity,scale] duration-150 ease-out motion-reduce:transition-none",
  "data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
].join(" ");

export const popupClasses = {
  positioner: "z-50 outline-none",
  shadow,
  /** The fade and scale from 95% every popup shares, from its own anchor point. */
  motion,
  surface: [
    "rounded-lg border border-border bg-popover p-1 text-popover-foreground outline-none",
    shadow,
    motion,
  ].join(" "),
  item: [
    "relative flex cursor-default select-none items-center gap-2 rounded-sm py-1.5 ps-2 pe-8 text-sm outline-none",
    "data-highlighted:bg-muted data-disabled:pointer-events-none data-disabled:opacity-50",
  ].join(" "),
  itemIndicator: "absolute end-2 flex size-4 items-center justify-center [&>svg]:size-4",
  groupLabel: "px-2 py-1.5 font-medium text-muted-foreground text-xs",
  separator: "-mx-1 my-1 h-px bg-border",
};
