"use client";

import { cn } from "cn";
import { forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { labelClasses } from "../../lib/label-classes.js";

export type LabelProps = PartProps<"label">;

/** A native label. Inside a Field, use FieldLabel instead: it finds its control by itself. */
export const Label = forwardRef<HTMLElement, LabelProps>(function Label(props, ref) {
  return usePart("label", "label", cn(holdHiddenInputs, labelClasses), props, ref);
});
