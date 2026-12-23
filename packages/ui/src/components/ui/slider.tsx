"use client";

import { Slider as BaseSlider } from "@base-ui/react/slider";
import { cn } from "cn";
import { Children, forwardRef } from "react";
import { labelClasses } from "./label.js";

export interface SliderOwnProps {
  /** An accessible name for each thumb, in order. Needed for range sliders, and when there is no SliderLabel. */
  thumbLabels?: string[];
}

export type SliderProps = BaseSlider.Root.Props & SliderOwnProps;

export const Slider = forwardRef<HTMLDivElement, SliderProps>(function Slider(
  { className, children, thumbLabels, value, defaultValue, thumbAlignment = "edge", ...props },
  ref,
) {
  const current = value ?? defaultValue;
  const count = Array.isArray(current) ? current.length : 1;
  const hasChildren = Children.toArray(children).length > 0;
  return (
    <BaseSlider.Root
      ref={ref}
      data-slot="slider"
      value={value}
      defaultValue={defaultValue}
      thumbAlignment={thumbAlignment}
      className={(state) =>
        cn(
          "flex w-full flex-col gap-2 data-disabled:cursor-not-allowed data-disabled:opacity-50",
          typeof className === "function" ? className(state) : className,
        )
      }
      {...props}
    >
      {hasChildren ? (
        <div data-slot="slider-header" className="flex items-center justify-between gap-3">
          {children}
        </div>
      ) : null}
      <BaseSlider.Control
        data-slot="slider-control"
        className="flex w-full touch-none select-none items-center py-2 data-[orientation=vertical]:h-40 data-[orientation=vertical]:w-auto data-[orientation=vertical]:justify-center data-[orientation=vertical]:px-2 data-[orientation=vertical]:py-0"
      >
        <BaseSlider.Track
          data-slot="slider-track"
          className="h-1.5 w-full rounded-full bg-input select-none data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1.5"
        >
          <BaseSlider.Indicator
            data-slot="slider-range"
            className="rounded-full bg-primary select-none"
          />
          {Array.from({ length: count }, (_, index) => {
            const name = thumbLabels?.[index];
            return (
              <BaseSlider.Thumb
                // The thumbs are positional and never reorder.
                // biome-ignore lint/suspicious/noArrayIndexKey: index is the thumb's identity
                key={index}
                index={index}
                data-slot="slider-thumb"
                getAriaLabel={name === undefined ? undefined : () => name}
                className="size-5 rounded-full border-2 border-primary bg-background shadow-xs select-none transition-[box-shadow] duration-150 motion-reduce:transition-none has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-background"
              />
            );
          })}
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  );
});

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
      className={(state) =>
        cn(labelClasses, typeof className === "function" ? className(state) : className)
      }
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
      className={(state) =>
        cn(
          "text-muted-foreground text-sm tabular-nums",
          typeof className === "function" ? className(state) : className,
        )
      }
      {...props}
    />
  );
});
