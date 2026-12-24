"use client";

import { Slider as BaseSlider } from "@base-ui/react/slider";
import { Children, forwardRef, type ReactElement, type Ref, type RefAttributes } from "react";
import { useFormReset } from "../../hooks/use-form-reset.js";
import { labelClasses } from "../../lib/label-classes.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

export interface SliderOwnProps {
  /** An accessible name for each thumb, in order. Needed for every thumb of a range. One thumb can take its name from SliderLabel or `aria-label` instead. */
  thumbLabels?: readonly string[] | undefined;
  /** A ref to the first thumb's input, for moving the focus to the slider from code. `ref` is the root element, which can't take the focus. */
  inputRef?: Ref<HTMLInputElement> | undefined;
}

/** `Value` is a number for one thumb, or a list of numbers with one entry per thumb. */
export type SliderProps<Value extends number | readonly number[] = number | readonly number[]> =
  BaseSlider.Root.Props<Value> & SliderOwnProps;

const headerClasses = [
  "flex items-start justify-between gap-3",
  // The value takes what the label leaves. Short of room it wraps first, down to 5rem or its longest
  // word, so that a one-word label stays whole. Only then does the label wrap. A value on its own, or
  // with a width or flex class of the user's, is left as it is.
  "[&>[data-slot=slider-value]:not(:only-child,[class*='w-'],[class*='flex-'],[class*='basis-'],[class*='grow'])]:max-w-max",
  "[&>[data-slot=slider-value]:not(:only-child,[class*='w-'],[class*='flex-'],[class*='basis-'],[class*='grow'])]:flex-[1_0_5rem]",
].join(" ");

const trackClasses = [
  "h-1.5 w-full rounded-[calc(var(--radius)*4)] bg-input select-none data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1.5",
  // The range and the thumbs are inside the track, and inherit this: their colours are the value.
  "[print-color-adjust:exact]",
  // The edge is drawn on top of the track, so that a thumb at either end stays flush with it.
  "forced-colors:before:absolute forced-colors:before:inset-0 forced-colors:before:rounded-[inherit] forced-colors:before:border forced-colors:before:border-[CanvasText] forced-colors:data-disabled:before:border-[GrayText]",
].join(" ");

const rangeClasses = [
  "rounded-[calc(var(--radius)*4)] bg-primary select-none",
  // It covers the track's edge, so it has the same one.
  "forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Highlight]",
  "forced-colors:data-disabled:border-[GrayText] forced-colors:data-disabled:bg-[GrayText]",
].join(" ");

const thumbClasses = [
  "size-5 rounded-[calc(var(--radius)*4)] border-2 border-primary bg-background shadow-xs select-none",
  "transition-[box-shadow] duration-150 motion-reduce:transition-none",
  "has-[:focus-visible]:outline-hidden has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-background",
  "data-invalid:border-destructive data-invalid:ring-[3px] data-invalid:ring-destructive/25",
  // Focused while invalid: the ring turns full-strength red, so focus still shows.
  "data-invalid:has-[:focus-visible]:ring-destructive",
  // The rim keeps it apart from the range and from a second thumb.
  "forced-colors:border-[Canvas] forced-colors:bg-[ButtonText] forced-colors:data-disabled:bg-[GrayText]",
  // Forced colours paint over the red and draw no ring, so the thumb itself changes.
  "forced-colors:data-invalid:border-[ButtonText] forced-colors:data-invalid:border-dashed forced-colors:data-invalid:bg-[Canvas]",
  "forced-colors:data-disabled:data-invalid:border-[GrayText] forced-colors:data-disabled:data-invalid:bg-[Canvas]",
].join(" ");

export const Slider = forwardRef<HTMLDivElement, SliderProps>(function Slider(
  {
    className,
    children,
    thumbLabels,
    inputRef,
    value,
    defaultValue,
    thumbAlignment = "edge",
    "aria-label": label,
    "aria-labelledby": labelledBy,
    "aria-describedby": describedBy,
    ...props
  },
  forwardedRef,
) {
  const { key, ref } = useFormReset(forwardedRef, { busy: "[data-dragging]" });
  const current = value ?? defaultValue;
  const count = Array.isArray(current) ? current.length : 1;
  // A single thumb is the control, so it takes the name and the description that would otherwise stop at the group.
  const single = count === 1;
  const namesThumb = single && thumbLabels?.[0] === undefined;
  const hasChildren = Children.toArray(children).length > 0;
  return (
    <BaseSlider.Root
      key={key}
      ref={ref}
      data-slot="slider"
      value={value}
      defaultValue={defaultValue}
      thumbAlignment={thumbAlignment}
      aria-label={namesThumb ? undefined : label}
      aria-labelledby={namesThumb ? undefined : labelledBy}
      aria-describedby={single ? undefined : describedBy}
      // On the group too, or its label and its value pass for text that is only too pale.
      aria-disabled={props.disabled || undefined}
      className={mergeClassName(
        [
          "flex w-full flex-col gap-2 data-disabled:cursor-not-allowed data-disabled:opacity-50",
          // Its parts turn grey instead.
          "forced-colors:data-disabled:opacity-100",
        ],
        className,
      )}
      {...props}
    >
      {hasChildren ? (
        <div data-slot="slider-header" className={headerClasses}>
          {children}
        </div>
      ) : null}
      <BaseSlider.Control
        data-slot="slider-control"
        // A finger that drags along it moves the thumb, and not a drawer around it.
        data-base-ui-swipe-ignore={props.orientation === "vertical" ? "y" : "x"}
        className="flex w-full touch-none select-none items-center py-2 data-[orientation=vertical]:h-40 data-[orientation=vertical]:w-auto data-[orientation=vertical]:justify-center data-[orientation=vertical]:px-2 data-[orientation=vertical]:py-0"
      >
        <BaseSlider.Track data-slot="slider-track" className={trackClasses}>
          <BaseSlider.Indicator data-slot="slider-range" className={rangeClasses} />
          {Array.from({ length: count }, (_, index) => (
            <BaseSlider.Thumb
              // The thumbs are positional and never reorder.
              // biome-ignore lint/suspicious/noArrayIndexKey: index is the thumb's identity
              key={index}
              index={index}
              inputRef={index === 0 ? inputRef : undefined}
              data-slot="slider-thumb"
              aria-label={namesThumb ? label : thumbLabels?.[index]}
              aria-labelledby={namesThumb ? labelledBy : undefined}
              aria-describedby={single ? describedBy : undefined}
              className={thumbClasses}
            />
          ))}
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  );
  // forwardRef loses the value's type, which onValueChange has to hand back.
}) as <Value extends number | readonly number[]>(
  props: SliderProps<Value> & RefAttributes<HTMLDivElement>,
) => ReactElement;

// A name without spaces, such as a file's, wraps and leaves the value its place.
const longText = "min-w-0 wrap-anywhere";
const disabledText = "forced-colors:data-disabled:text-[GrayText]";

export type SliderLabelProps = BaseSlider.Label.Props;

export const SliderLabel = forwardRef<HTMLDivElement, SliderLabelProps>(function SliderLabel(
  { className, ...props },
  ref,
) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: Base UI's Slider.Label links to its thumbs through the Slider root's context
    <BaseSlider.Label
      ref={ref}
      data-slot="slider-label"
      className={mergeClassName([labelClasses, longText, disabledText], className)}
      {...props}
    />
  );
});

export type SliderValueProps = BaseSlider.Value.Props;

export const SliderValue = forwardRef<HTMLOutputElement, SliderValueProps>(function SliderValue(
  { className, ...props },
  ref,
) {
  return (
    <BaseSlider.Value
      ref={ref}
      data-slot="slider-value"
      className={mergeClassName(
        // The label's line height, so that their first lines stand on one baseline.
        ["text-end text-muted-foreground text-sm leading-snug tabular-nums", disabledText],
        className,
      )}
      {...props}
    />
  );
});
