import { cn } from "cn";
import { buttonVariants } from "./button-variants.js";
import { popupClasses } from "./popup-styles.js";

/**
 * The frame Dialog, Alert Dialog and Drawer share, by part. The close button's position and size
 * are here so every frame that has one matches.
 */
export const dialogClasses = {
  backdrop: [
    // The fallback is the light value: a copied component may be in a project without our tokens.
    "fixed inset-0 z-50 bg-[var(--overlay,color-mix(in_oklab,var(--foreground)_22%,transparent))]",
    "transition-opacity duration-150 ease-out motion-reduce:transition-none",
    "data-ending-style:opacity-0 data-starting-style:opacity-0",
    // iOS Safari: keep the backdrop covering the page while the toolbar resizes.
    "supports-[-webkit-touch-callout:none]:absolute",
  ].join(" "),
  viewport:
    "fixed inset-0 z-50 grid place-items-center overflow-y-auto overscroll-contain p-4 sm:p-6",
  popup: [
    // min-w-0: as the viewport's grid item, content wider than the screen would otherwise widen it.
    "relative flex w-full min-w-0 max-w-lg flex-col gap-5 rounded-xl bg-popover p-6 text-popover-foreground outline-none",
    popupClasses.shadow,
    // Forced colours draw no shadow, so the edge needs a line.
    "forced-colors:border",
    "transition-[opacity,scale] duration-150 ease-out motion-reduce:transition-none",
    "data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
  ].join(" "),
  header: "flex flex-col gap-1.5",
  footer: "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
  title: "wrap-break-word font-semibold text-lg leading-snug tracking-tight",
  description: "wrap-break-word text-muted-foreground text-sm",
  close: cn(
    buttonVariants({ variant: "ghost", size: "icon-sm" }),
    // Level with the first line of the title.
    "absolute end-4 top-5 text-muted-foreground hover:text-foreground",
  ),
};

/**
 * Wraps `onOpenChange` so a popup stays open when the press that would close it landed on a toast.
 * Base UI counts a toast, which sits outside the popup, as an outside press.
 */
export function keepOpenOnToastPress<
  Details extends { reason: string; event: Event; cancel(): void },
>(
  onOpenChange?: (open: boolean, details: Details) => void,
): (open: boolean, details: Details) => void {
  return (open, details) => {
    const target = details.event.target;
    if (
      !open &&
      details.reason === "outside-press" &&
      target instanceof Element &&
      target.closest('[data-slot="toast-viewport"]')
    ) {
      details.cancel();
      return;
    }
    onOpenChange?.(open, details);
  };
}
