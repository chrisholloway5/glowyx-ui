import { cn } from "cn";
import { holdHiddenInputs } from "./hold-hidden-inputs.js";

/**
 * The look of a card's root, shared by Card and the effects that are cards.
 * Kept free of "use client" so any module can import it.
 */
export const cardClasses = cn(
  holdHiddenInputs,
  "flex min-w-0 flex-col gap-(--glowyx-card-gap,--spacing(5)) rounded-(--glowyx-card-radius,var(--glowyx-radius-card,--theme(--radius-xl))) border-(length:--glowyx-card-line,var(--glowyx-line,1px)) border-border bg-card py-(--glowyx-card-pad,var(--glowyx-pad-card,--spacing(6))) text-card-foreground shadow-foreground/6 shadow-xs",
);
