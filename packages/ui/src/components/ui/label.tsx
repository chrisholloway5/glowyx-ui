"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { forwardRef } from "react";

/** The look of every label-like part: Label, FieldLabel, FieldsetLegend, SelectLabel, SliderLabel. */
export const labelClasses = [
  "inline-flex items-center gap-2 font-medium text-foreground text-sm leading-snug select-none",
  "has-disabled:cursor-not-allowed has-disabled:opacity-50",
  "has-data-disabled:cursor-not-allowed has-data-disabled:opacity-50",
  // The label dims a disabled control inside it, so the control does not dim itself again.
  "[&_[data-slot][data-disabled]]:opacity-100",
].join(" ");

export type LabelProps = Omit<useRender.ComponentProps<"label">, "ref">;

/** A native label. Inside a Field, use FieldLabel instead: it finds its control by itself. */
export const Label = forwardRef<HTMLElement, LabelProps>(function Label(
  { render, className, ...props },
  ref,
) {
  const own: Record<string, unknown> = {
    "data-slot": "label",
    className: cn(labelClasses, className),
  };
  return useRender({
    defaultTagName: "label",
    render,
    ref,
    props: mergeProps<"label">(own, props),
  });
});
