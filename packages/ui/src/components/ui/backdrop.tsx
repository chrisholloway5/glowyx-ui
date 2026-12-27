"use client";

import { cn } from "cn";
import { forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import {
  MotionScope,
  type MotionScopeProps,
  PauseMotionButton,
  type PauseMotionButtonProps,
} from "../effects/pause-motion.js";

export interface BackdropOwnProps extends Omit<MotionScopeProps, "children"> {
  /**
   * How high it is at least. `hero` is 44rem or four fifths of the window, whichever is less, and
   * `screen` the whole window. What it holds may make it higher. Default `auto`.
   */
  height?: "auto" | "hero" | "screen" | undefined;
  /**
   * The ground below the effects. `dark` and `light` hold in both modes, and turn the colours of
   * everything inside. Default `background`.
   */
  surface?: "background" | "card" | "muted" | "dark" | "light" | undefined;
  /** Leaves the layers where they are while the page scrolls over them. Default `false`. */
  fixed?: boolean | undefined;
}
export type BackdropProps = BackdropOwnProps & PartProps<"div">;

const heights = {
  // Or the margins of the words fall out of it. Without weight, for what is a flex box already.
  auto: "[:where(&)]:flow-root",
  hero: "flex min-h-[min(44rem,80svh)] flex-col justify-center",
  screen: "flex min-h-svh flex-col justify-center",
} as const;

const surfaces = {
  background: "bg-background",
  card: "bg-card text-card-foreground",
  muted: "bg-muted text-foreground",
  dark: "dark bg-background text-foreground",
  light: "light bg-background text-foreground",
} as const;

/**
 * A part of the page with effects behind its content. It is a stacking context of its own, so a layer
 * never falls behind the page's colour and never covers a button, without a z-index from you. It is a
 * MotionScope as well.
 */
export const Backdrop = forwardRef<HTMLElement, BackdropProps>(function Backdrop(
  {
    height = "auto",
    surface = "background",
    fixed = false,
    paused,
    defaultPaused,
    onPausedChange,
    storageKey,
    ...props
  },
  ref,
) {
  const part = usePart(
    "div",
    "backdrop",
    cn(
      "group/backdrop relative isolate min-w-0 rounded-[inherit]",
      // Clip, not hidden: what is sticky inside goes on sticking to the window. Layers that stay are the
      // window's, and nothing here cuts them off.
      fixed ? "overflow-x-clip" : "overflow-clip",
      heights[height],
      surfaces[surface],
    ),
    props,
    ref,
    { "data-fixed": fixed ? "" : undefined, "data-surface": surface },
  );
  return (
    <MotionScope {...{ paused, defaultPaused, onPausedChange, storageKey }}>{part}</MotionScope>
  );
});

export type BackdropLayerProps = PartProps<"div">;

/** Holds the effects, or a picture, from the back to the front. Screen readers pass over it. */
export const BackdropLayer = forwardRef<HTMLElement, BackdropLayerProps>(
  function BackdropLayer(props, ref) {
    return usePart(
      "div",
      "backdrop-layer",
      cn(
        "pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]",
        // As high as the window without a phone's address bar: a bar that comes and goes resizes nothing.
        "group-data-fixed/backdrop:fixed group-data-fixed/backdrop:bottom-auto group-data-fixed/backdrop:h-lvh group-data-fixed/backdrop:rounded-none",
      ),
      props,
      ref,
      { "aria-hidden": true },
    );
  },
);

export interface BackdropContentOwnProps {
  /** Where the words stand. Default `start`. */
  align?: "start" | "center" | "end" | undefined;
  /**
   * A ground for words that don't stand in the quiet zone of an effect: `soft` has no edge, `glass` is
   * a pane with a border. Default `none`.
   */
  panel?: "none" | "soft" | "glass" | undefined;
}
export type BackdropContentProps = BackdropContentOwnProps & PartProps<"div">;

const aligns = {
  start: "items-start text-start",
  center: "mx-auto items-center text-center",
  end: "ms-auto items-end text-end",
} as const;

const panels = {
  none: "",
  // Four fifths of the ground leave muted words 4.5:1 over every effect of ours. It ends 2rem outside.
  soft: [
    "relative before:pointer-events-none before:absolute before:-inset-8 before:-z-1 before:bg-background/80 before:content-['']",
    "before:mask-[linear-gradient(90deg,transparent,#000_2rem,#000_calc(100%-2rem),transparent),linear-gradient(transparent,#000_2rem,#000_calc(100%-2rem),transparent)] before:mask-intersect",
    "forced-colors:before:hidden",
  ].join(" "),
  glass:
    "rounded-(--glowyx-backdrop-panel-radius,--theme(--radius-xl)) border border-border bg-popover/75 p-6 text-popover-foreground backdrop-blur-md sm:p-8",
} as const;

/**
 * The words in front, in a column that is easy to read. Leave it out where a Section, a Container or a
 * Card gives them their place.
 */
export const BackdropContent = forwardRef<HTMLElement, BackdropContentProps>(
  function BackdropContent({ align = "start", panel = "none", ...props }, ref) {
    return usePart(
      "div",
      "backdrop-content",
      cn(
        "flex w-[calc(100%-2*var(--glowyx-backdrop-gutter))] max-w-2xl flex-col gap-4 [--glowyx-backdrop-gutter:1rem] sm:[--glowyx-backdrop-gutter:2rem]",
        "mx-(--glowyx-backdrop-gutter) my-12 min-w-0 wrap-break-word sm:my-16",
        // A column that isn't stretched is as wide as its longest word, unless it is told not to.
        "[:where(&)>*]:max-w-full",
        aligns[align],
        panels[panel],
      ),
      props,
      ref,
      { "data-align": align, "data-panel": panel },
    );
  },
);

export interface BackdropPauseOwnProps {
  /** The corner. Default `bottom-end`. */
  position?: "bottom-end" | "bottom-start" | "top-end" | undefined;
}
export type BackdropPauseProps = BackdropPauseOwnProps & PauseMotionButtonProps;

const corners = {
  "bottom-end": "end-3 bottom-3",
  "bottom-start": "start-3 bottom-3",
  "top-end": "end-3 top-3",
} as const;

/** Stops the effects of this Backdrop, from a corner. Write it after the content: it is reached last. */
export const BackdropPause = forwardRef<HTMLElement, BackdropPauseProps>(function BackdropPause(
  { position = "bottom-end", iconOnly = true, variant = "outline", className, ...props },
  ref,
) {
  return (
    <PauseMotionButton
      ref={ref}
      data-position={position}
      iconOnly={iconOnly}
      variant={variant}
      className={mergeClassName(
        // In a fixed one the corner is the window's.
        ["absolute z-10 group-data-fixed/backdrop:fixed", corners[position]],
        className,
      )}
      {...props}
    />
  );
});
