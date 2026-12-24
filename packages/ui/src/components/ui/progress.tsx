"use client";

import { Progress as BaseProgress } from "@base-ui/react/progress";
import { Children, forwardRef } from "react";
import { labelClasses } from "../../lib/label-classes.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

// The direction property is 1, or -1 in a right-to-left page, so the bar runs from the inline start to the inline end.
const keyframes =
  "@keyframes glowyx-progress-indeterminate{from{transform:translateX(calc(-100% * var(--glowyx-progress-dir, 1)))}to{transform:translateX(calc(250% * var(--glowyx-progress-dir, 1)))}}";

const headerClasses = [
  "flex items-start justify-between gap-3",
  // The value takes what the label leaves. Short of room it wraps first, down to 5rem or its longest
  // word, so that a one-word label stays whole. Only then does the label wrap. A value on its own, or
  // with a width or flex class of the user's, is left as it is.
  "[&>[data-slot=progress-value]:not(:only-child,[class*='w-'],[class*='flex-'],[class*='basis-'],[class*='grow'])]:max-w-max",
  "[&>[data-slot=progress-value]:not(:only-child,[class*='w-'],[class*='flex-'],[class*='basis-'],[class*='grow'])]:flex-[1_0_5rem]",
].join(" ");

const trackClasses = [
  "relative h-(--glowyx-progress-size,--spacing(2)) w-full overflow-hidden rounded-(--glowyx-progress-radius,calc(var(--radius)*4)) bg-muted",
  // The fill is inside the track, and inherits this: the two colours are the value.
  "[print-color-adjust:exact]",
  // On white paper an empty track is all but invisible from light mode, and from dark mode it looks full.
  "print:border print:border-input print:bg-transparent",
  "forced-colors:border forced-colors:border-[CanvasText]",
].join(" ");

const indicatorClasses = [
  // Base UI gives it the track's own height inline, which is too high once the track has a border.
  "forced-colors:h-full! print:h-full!",
  "h-full rounded-(--glowyx-progress-radius,calc(var(--radius)*4)) bg-primary transition-[width] duration-150 motion-reduce:transition-none forced-colors:bg-[Highlight]",
  "rtl:[--glowyx-progress-dir:-1] data-indeterminate:w-2/5 data-indeterminate:animate-[glowyx-progress-indeterminate_1.5s_ease-in-out_infinite]",
  "motion-reduce:data-indeterminate:w-full motion-reduce:data-indeterminate:animate-none motion-reduce:data-indeterminate:opacity-70 forced-colors:motion-reduce:data-indeterminate:opacity-100",
  // Held still it fills the track, so stripes tell it from a finished bar, in forced colours too.
  "motion-reduce:data-indeterminate:[mask-image:repeating-linear-gradient(-45deg,#000_0_6px,transparent_6px_12px)]",
  "print:data-indeterminate:w-full print:data-indeterminate:animate-none print:data-indeterminate:[mask-image:repeating-linear-gradient(-45deg,#000_0_6px,transparent_6px_12px)]",
].join(" ");

export type ProgressProps = BaseProgress.Root.Props;

/** `value` is a number, or `null` for a task whose length isn't known. */
export const Progress = forwardRef<HTMLDivElement, ProgressProps>(function Progress(
  { className, children, value, ...props },
  ref,
) {
  const hasChildren = Children.toArray(children).length > 0;
  return (
    <BaseProgress.Root
      ref={ref}
      data-slot="progress"
      value={value}
      className={mergeClassName("flex w-full flex-col gap-2", className)}
      {...props}
    >
      {hasChildren ? (
        <div data-slot="progress-header" className={headerClasses}>
          {children}
        </div>
      ) : null}
      <BaseProgress.Track data-slot="progress-track" className={trackClasses}>
        <BaseProgress.Indicator data-slot="progress-indicator" className={indicatorClasses} />
      </BaseProgress.Track>
      {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
      {value === null ? (
        <style {...{ href: "glowyx-progress", precedence: "default" }}>{keyframes}</style>
      ) : null}
    </BaseProgress.Root>
  );
});

// A name without spaces, such as a file's, wraps and leaves the value its place.
const longText = "min-w-0 wrap-anywhere";

export type ProgressLabelProps = BaseProgress.Label.Props;

export const ProgressLabel = forwardRef<HTMLSpanElement, ProgressLabelProps>(function ProgressLabel(
  { className, ...props },
  ref,
) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: Base UI's Progress.Label names the progressbar through the Progress root's context
    <BaseProgress.Label
      ref={ref}
      data-slot="progress-label"
      className={mergeClassName([labelClasses, longText], className)}
      {...props}
    />
  );
});

export type ProgressValueProps = BaseProgress.Value.Props;

export const ProgressValue = forwardRef<HTMLSpanElement, ProgressValueProps>(function ProgressValue(
  { className, ...props },
  ref,
) {
  return (
    <BaseProgress.Value
      ref={ref}
      data-slot="progress-value"
      className={mergeClassName(
        // The label's line height, so that their first lines stand on one baseline.
        "text-end text-muted-foreground text-sm leading-snug tabular-nums",
        className,
      )}
      {...props}
    />
  );
});
