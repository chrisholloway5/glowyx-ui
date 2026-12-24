import { cn } from "cn";
import { buttonVariants } from "./button-variants.js";

/**
 * The frame Dialog, Alert Dialog and Drawer share, by part. The close button's position and size
 * are here so every frame that has one matches.
 */
export const dialogClasses = {
  backdrop: [
    // The fallback is the light value: a copied component may be in a project without our tokens.
    "fixed inset-0 z-50 bg-[var(--overlay,oklch(0.18_0.02_265_/_0.22))]",
    "transition-opacity duration-150 ease-out motion-reduce:transition-none",
    "data-ending-style:opacity-0 data-starting-style:opacity-0",
    // iOS Safari: keep the backdrop covering the page while the toolbar resizes.
    "supports-[-webkit-touch-callout:none]:absolute",
  ].join(" "),
  viewport:
    "fixed inset-0 z-50 grid place-items-center overflow-y-auto overscroll-contain p-4 sm:p-6",
  popup: [
    // min-w-0: as the viewport's grid item, content wider than the screen would otherwise widen it.
    "relative flex w-full min-w-0 max-w-(--glowyx-dialog-width,var(--glowyx-width-dialog,--theme(--container-lg))) flex-col gap-(--glowyx-dialog-gap,--spacing(5)) rounded-(--glowyx-dialog-radius,var(--glowyx-radius-card,--theme(--radius-xl))) bg-popover p-(--glowyx-dialog-pad,var(--glowyx-pad-dialog,--spacing(6))) text-popover-foreground outline-none",
    "shadow-[shadow:var(--glowyx-dialog-shadow,var(--glowyx-shadow-dialog,var(--popup-shadow,0_12px_32px_oklch(0.18_0.02_265_/_0.2))))]",
    // Forced colours draw no shadow, so the edge needs a line.
    "forced-colors:border",
    "transition-[opacity,scale] duration-150 ease-out motion-reduce:transition-none",
    "data-ending-style:scale-(--glowyx-pop-scale,0.95) data-ending-style:opacity-0 data-starting-style:scale-(--glowyx-pop-scale,0.95) data-starting-style:opacity-0",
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
