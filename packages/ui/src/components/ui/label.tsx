"use client";

import { forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";

/** The look of every label-like part: Label, FieldLabel, FieldsetLegend, SelectLabel, SliderLabel. */
export const labelClasses = [
  "inline-flex items-center gap-2 font-medium text-foreground text-sm leading-snug select-none",
  "has-disabled:cursor-not-allowed has-disabled:opacity-50",
  "has-data-disabled:cursor-not-allowed has-data-disabled:opacity-50",
  // The label dims a disabled control inside it, so the control does not dim itself again.
  "[&_[data-slot][data-disabled]]:opacity-100",
].join(" ");

export type LabelProps = PartProps<"label">;

/** A native label. Inside a Field, use FieldLabel instead: it finds its control by itself. */
export const Label = forwardRef<HTMLElement, LabelProps>(function Label(props, ref) {
  // relative holds a control's hidden input, or it would escape a scrolling container.
  return usePart("label", "label", `relative ${labelClasses}`, props, ref);
});
