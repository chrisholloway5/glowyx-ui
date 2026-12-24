import { cn } from "cn";
import { holdHiddenInputs } from "./hold-hidden-inputs.js";

/**
 * The look of a card's root, shared by Card and the effects that are cards.
 * Kept free of "use client" so any module can import it.
 */
export const cardClasses = cn(
  holdHiddenInputs,
  "flex min-w-0 flex-col gap-5 rounded-xl border border-border bg-card py-6 text-card-foreground shadow-foreground/6 shadow-xs",
);
