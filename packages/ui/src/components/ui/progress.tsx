"use client";

import { Progress as BaseProgress } from "@base-ui/react/progress";
import { cn } from "cn";
import { Children, createContext, forwardRef, useContext } from "react";
import { labelClasses } from "../../lib/label-classes.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { type Tone, toneRing } from "../../lib/tone-styles.js";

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

const sizeClasses = {
  xs: "h-1",
  sm: "h-1.5",
  md: "h-(--glowyx-progress-size,--spacing(2))",
  lg: "h-4",
};

/** The track, and in a row of steps each of them. */
const trackClasses = [
  "relative overflow-hidden bg-muted",
  // The fill is inside the track, and inherits this: the two colours are the value.
  "[print-color-adjust:exact]",
  // On white paper an empty track is all but invisible from light mode, and from dark mode it looks full.
  "print:border print:border-input print:bg-transparent",
  "forced-colors:border forced-colors:border-[CanvasText]",
  // Between the two lines of a border there has to be room for the fill, however thin a page makes it.
  "forced-colors:min-h-1 print:min-h-1",
].join(" ");

const round = "rounded-(--glowyx-progress-radius,calc(var(--radius)*4))";

const indicatorClasses = [
  // Base UI gives it the track's own height inline, which is too high once the track has a border.
  "forced-colors:h-full! print:h-full!",
  "h-full transition-[width] duration-150 motion-reduce:transition-none forced-colors:bg-[Highlight]",
  "rtl:[--glowyx-progress-dir:-1] data-indeterminate:w-2/5 data-indeterminate:animate-[glowyx-progress-indeterminate_1.5s_ease-in-out_infinite]",
  "motion-reduce:data-indeterminate:w-full motion-reduce:data-indeterminate:animate-none motion-reduce:data-indeterminate:opacity-70 forced-colors:motion-reduce:data-indeterminate:opacity-100",
  // Held still it fills the track, so stripes tell it from a finished bar, in forced colours too.
  "motion-reduce:data-indeterminate:[mask-image:repeating-linear-gradient(-45deg,#000_0_6px,transparent_6px_12px)]",
  "print:data-indeterminate:w-full print:data-indeterminate:animate-none print:data-indeterminate:[mask-image:repeating-linear-gradient(-45deg,#000_0_6px,transparent_6px_12px)]",
].join(" ");

export interface ProgressOwnProps {
  /** How high the bar is: 4, 6, 8 or 16px, which grow with the page's text. Default `"md"`. */
  size?: "xs" | "sm" | "md" | "lg" | undefined;
  /** The colour of the bar. Default `"brand"`. */
  tone?: Tone | undefined;
  /**
   * How much is ready ahead of `value`, such as the part of a film that is loaded. It is drawn paler,
   * behind the bar, and not read out.
   */
  buffer?: number | undefined;
  /**
   * Draws so many equal pieces, for a count of steps. `value` is then how many are done, and is written
   * and read as "Step 2 of 5". It takes the place of `max`.
   */
  steps?: number | undefined;
  /** The words for `steps`. Default ``(value, steps) => `Step ${value} of ${steps}` ``. */
  stepText?: ((value: number, steps: number) => string) | undefined;
}

export type ProgressProps = ProgressOwnProps & BaseProgress.Root.Props;

/** With more pieces than this, the gaps would be wider than the pieces on a phone: it is one bar then. */
const MOST = 30;

const defaultStepText = (value: number, steps: number) => `Step ${Math.floor(value)} of ${steps}`;

/** What ProgressValue writes when the bar counts steps. */
const StepContext = createContext<string | undefined>(undefined);

/** `value` is a number, or `null` for a task whose length isn't known. */
export const Progress = forwardRef<HTMLDivElement, ProgressProps>(function Progress(
  {
    className,
    children,
    value,
    size = "md",
    tone = "brand",
    buffer,
    steps: stepsProp,
    stepText = defaultStepText,
    ...props
  },
  ref,
) {
  const hasChildren = Children.toArray(children).length > 0;
  const steps = stepsProp !== undefined && stepsProp >= 1 ? Math.round(stepsProp) : undefined;
  const { min = 0, max = 100 } = steps ? { max: steps } : props;
  const isKnown = value !== null && Number.isFinite(value);
  const text = steps && isKnown ? stepText(Math.min(steps, Math.max(0, value)), steps) : undefined;
  const height = sizeClasses[size];
  const fill =
    tone === "brand"
      ? "bg-(--glowyx-progress-fill,--theme(--color-primary))"
      : "bg-(--glowyx-tone)";
  const ahead = ((buffer ?? min) - min) / (max - min);

  return (
    <StepContext.Provider value={text}>
      <BaseProgress.Root
        ref={ref}
        data-slot="progress"
        data-size={size}
        data-tone={tone}
        value={value}
        suppressHydrationWarning
        className={mergeClassName(
          cn("flex w-full flex-col gap-2", tone !== "brand" && toneRing[tone]),
          className,
        )}
        {...(text !== undefined && { getAriaValueText: () => text })}
        {...props}
        {...(steps && { min, max })}
      >
        {hasChildren ? (
          <div data-slot="progress-header" className={headerClasses}>
            {children}
          </div>
        ) : null}
        {steps && isKnown && steps <= MOST ? (
          <div data-slot="progress-steps" className={cn("flex w-full gap-0.5", height)}>
            {Array.from({ length: steps }, (_, index) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: a step is nothing but its place
                key={index}
                data-slot="progress-step"
                className={cn(
                  trackClasses,
                  "h-full min-w-0 flex-1 first:rounded-s-(--glowyx-progress-radius,calc(var(--radius)*4)) last:rounded-e-(--glowyx-progress-radius,calc(var(--radius)*4))",
                )}
              >
                <div
                  data-slot="progress-step-fill"
                  className={cn(indicatorClasses, fill)}
                  style={{ width: `${Math.min(1, Math.max(0, value - index)) * 100}%` }}
                />
              </div>
            ))}
          </div>
        ) : (
          <BaseProgress.Track
            data-slot="progress-track"
            className={cn(trackClasses, "w-full", height, round)}
          >
            {isKnown && ahead > 0 && (
              <div
                data-slot="progress-buffer"
                className={cn(
                  "absolute inset-y-0 start-0 opacity-35 transition-[width] duration-150 motion-reduce:transition-none forced-colors:bg-[GrayText] forced-colors:opacity-100",
                  round,
                  fill,
                )}
                style={{ width: `${Math.min(1, ahead) * 100}%` }}
              />
            )}
            <BaseProgress.Indicator
              data-slot="progress-indicator"
              className={cn("relative", indicatorClasses, round, fill)}
            />
          </BaseProgress.Track>
        )}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        {value === null ? (
          <style {...{ href: "glowyx-progress", precedence: "default" }}>{keyframes}</style>
        ) : null}
      </BaseProgress.Root>
    </StepContext.Provider>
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
  { className, children, ...props },
  ref,
) {
  const stepText = useContext(StepContext);
  return (
    <BaseProgress.Value
      ref={ref}
      data-slot="progress-value"
      className={mergeClassName(
        // The label's line height, so that their first lines stand on one baseline.
        "text-end text-muted-foreground text-sm leading-snug tabular-nums",
        className,
      )}
      suppressHydrationWarning
      {...props}
    >
      {stepText === undefined
        ? children
        : (_, value) => (children ? children(stepText, value) : stepText)}
    </BaseProgress.Value>
  );
});
