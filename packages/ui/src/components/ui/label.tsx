import { cn } from "cn";
import { forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { labelClasses } from "../../lib/label-classes.js";

export type LabelProps = PartProps<"label">;

/**
 * A native label that lines up its text and the control in it. Each run of text and each link gets a
 * column of its own, so put a sentence with links into one `<span>`. Glowyx UI's Field has its own
 * label part, which finds its control by itself.
 */
export const Label = forwardRef<HTMLElement, LabelProps>(function Label(props, ref) {
  return usePart("label", "label", cn(holdHiddenInputs, labelClasses), props, ref);
});
