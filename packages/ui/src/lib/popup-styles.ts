/**
 * Classes the popups and dialogs share, by part.
 * Kept free of "use client" so any module can import it.
 */
import { cn } from "cn";

/**
 * The shadow popups and dialogs share, written once. The fallback is the light value: a copied
 * component may be in a project without our tokens. The `shadow:` hint tells `cn` that this is a
 * shadow, so a user's own `shadow-none` replaces it. Tailwind can't see the colour inside a
 * variable, so `shadow-red-500` does nothing here: another colour goes in `--popup-shadow`.
 */
const shadow =
  "shadow-[shadow:var(--glowyx-shadow-popup,var(--popup-shadow,0_12px_32px_oklch(0.18_0.02_265_/_0.2)))]";

const motion = [
  "origin-(--transform-origin) transition-[opacity,scale] duration-150 ease-out motion-reduce:transition-none",
  "data-ending-style:scale-(--glowyx-pop-scale,0.95) data-ending-style:opacity-0 data-starting-style:scale-(--glowyx-pop-scale,0.95) data-starting-style:opacity-0",
].join(" ");

export const popupClasses = {
  positioner: "z-50 outline-none",
  shadow,
  /** The fade and scale from 95% every popup shares, from its own anchor point. */
  motion,
  surface: [
    "max-w-(--available-width) wrap-break-word rounded-(--glowyx-radius-popup,--theme(--radius-lg)) border-(length:--glowyx-line,1px) border-border bg-popover p-(--glowyx-pad-popup,--spacing(1)) text-popover-foreground outline-none",
    shadow,
    motion,
  ].join(" "),
  item: [
    "relative flex cursor-(--glowyx-cursor-choice,default) select-none items-center gap-2 rounded-(--glowyx-radius-item,max(0px,var(--glowyx-radius-popup,--theme(--radius-sm)_+_var(--glowyx-pad-popup,--spacing(1)))_-_var(--glowyx-pad-popup,--spacing(1)))) py-(--glowyx-pad-item,--spacing(1.5)) ps-2 pe-8 text-sm wrap-anywhere outline-none",
    // No specificity, so that a size of the icon's own wins.
    "[:where(&)>:where(svg)]:size-4",
    // What has no text to wrap keeps its size: an icon, a colour dot, a picture, a key.
    "[:where(&)>:where(svg,:empty,[data-slot=kbd])]:shrink-0",
    // So does a last part that holds only text for screen readers, as a dot with a name does.
    "[:where(&)>:where(:not(:has(+:not([data-slot$=-indicator],[data-slot=menu-shortcut]))):has(>.sr-only:only-child))]:shrink-0",
    // Text may break in mid-word to make room, but not the last part of an item (a count, a code):
    // it keeps its words, and wraps between them before anything else gives way.
    "[:where(&)>:where(:not(svg,:has(+:not([data-slot$=-indicator],[data-slot=menu-shortcut]))))]:wrap-break-word [:where(&)>:where(:not(svg,:empty,[data-slot=kbd],:has(>.sr-only:only-child),:has(+:not([data-slot$=-indicator],[data-slot=menu-shortcut]))))]:shrink-999",
    // A word that is longer than the row still breaks: at the row's width, less an icon and its gap,
    // or less what else stands before it, up to a large Avatar.
    "[:where(&:not(:has(>svg)))>:where(:first-child,[data-slot])]:max-w-full [:where(&:has(>svg))>:where(:first-child,[data-slot])]:max-w-[calc(100%-1.5rem)]",
    "[:where(&)>:where(:not(:first-child,[data-slot]))]:max-w-[calc(100%-3.5rem)]",
    // Right after an icon, by its place: with `svg + *` in a stylesheet, a browser styles all that stands
    // beside anything a page adds anew.
    "[:where(&:has(>svg:first-child))>:where(:nth-child(2))]:max-w-[calc(100%-1.5rem)] [:where(&:has(>svg:nth-child(2)))>:where(:nth-child(3))]:max-w-[calc(100%-1.5rem)] [:where(&:has(>svg:nth-child(3)))>:where(:nth-child(4))]:max-w-[calc(100%-1.5rem)]",
    // A shortcut that doesn't fit beside its label goes below it, at the item's end.
    "has-[>[data-slot=menu-shortcut]]:flex-wrap has-[>[data-slot=menu-shortcut]]:gap-y-0",
    // The fill alone is under 1.2:1 against the popup, so a line in `input` (3:1) marks the item.
    "data-highlighted:bg-muted data-highlighted:inset-ring data-highlighted:inset-ring-input",
    // The arrow keys stop at a disabled item. Half of `input` would be 1.7:1, half of this is 3.5:1.
    "data-disabled:pointer-events-none data-disabled:opacity-50 data-disabled:data-highlighted:inset-ring-foreground",
    // Forced colours: a filled row, and all that is in it takes the row's colours.
    "forced-colors:not-data-disabled:data-highlighted:bg-[Highlight] forced-colors:not-data-disabled:data-highlighted:text-[HighlightText]",
    "forced-colors:not-data-disabled:data-highlighted:forced-color-adjust-none forced-colors:data-highlighted:inset-ring-0",
    "forced-colors:**:text-inherit forced-colors:not-data-disabled:data-highlighted:**:bg-transparent",
    // A disabled item stays grey, with a line round it when highlighted.
    "forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
    "forced-colors:data-disabled:data-highlighted:-outline-offset-2 forced-colors:data-disabled:data-highlighted:outline-2 forced-colors:data-disabled:data-highlighted:outline-[Highlight] forced-colors:data-disabled:data-highlighted:outline-solid",
  ].join(" "),
  itemIndicator: "absolute end-2 flex size-4 items-center justify-center [&>svg]:size-4",
  groupLabel:
    "[:where(&:has(.sr-only))]:relative px-2 py-1.5 font-medium text-muted-foreground text-xs",
  separator: "my-1 h-(--glowyx-line,1px) bg-border forced-colors:bg-[CanvasText]",
};

/** The popup of a menu and of a context menu. */
export const menuContentClasses = cn(
  popupClasses.surface,
  "rounded-(--glowyx-menu-radius,var(--glowyx-radius-popup,--theme(--radius-lg)))",
  "min-w-(--glowyx-menu-width,--spacing(32)) max-h-(--available-height) overflow-y-auto",
);
