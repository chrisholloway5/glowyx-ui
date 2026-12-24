"use client";

import { useDirection } from "@base-ui/react/direction-provider";
import type { Slider } from "@base-ui/react/slider";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

export interface UseSeekSliderOptions {
  /** Where the recording is, in seconds. */
  time: number;
  /** The first place one can go to, in seconds. Default `0`. */
  start?: number | undefined;
  /** The last one. While it isn't known, `null`, the slider is out of use. */
  end: number | null;
  /** Called with the place to go to: at each key, and at the end of a drag. */
  onSeek: (time: number) => void;
  /** Called with the place under the thumb while it is dragged, and with `null` afterwards. */
  onPreview?: ((time: number | null) => void) | undefined;
  /** Also goes there in mid-drag, once the pointer has rested for so many milliseconds. */
  settle?: number | undefined;
  /** What a screen reader says for a place. */
  text: (time: number) => string;
}

type RootProps = Pick<
  Slider.Root.Props<number>,
  | "value"
  | "min"
  | "max"
  | "step"
  | "disabled"
  | "onValueChange"
  | "onValueCommitted"
  | "onPointerDownCapture"
>;
type ThumbProps = Pick<
  Slider.Thumb.Props,
  "aria-valuetext" | "onKeyDown" | "onFocus" | "onBlur"
> & { "data-keyed"?: "" | undefined };

export interface UseSeekSliderReturn {
  /** Where the thumb is: the place under the pointer during a drag, else the recording's. */
  shown: number;
  /** The same from 0 at the start to 1 at the end. */
  fraction: number;
  dragging: boolean;
  /** For Base UI's `Slider.Root`. */
  rootProps: RootProps;
  /**
   * For its `Slider.Thumb`. It has `data-keyed` once a key was pressed: a browser may not say
   * `:focus-visible` when the focus came by a press.
   */
  thumbProps: ThumbProps;
}

/** Base UI adds a way to keep its own handler from running. */
type BaseUIKeyboardEvent = KeyboardEvent<HTMLInputElement> & {
  preventBaseUIHandler?: (() => void) | undefined;
};

/** How far an arrow key goes, in seconds. In something short it is a tenth of the length. */
const STEP = 5;

/**
 * Makes a Base UI slider one that goes through a recording: the arrow keys go 5 seconds, the page keys
 * a tenth, dragging asks for one place only and Escape gives a drag up.
 */
export function useSeekSlider({
  time,
  start = 0,
  end,
  onSeek,
  onPreview,
  settle,
  text,
}: UseSeekSliderOptions): UseSeekSliderReturn {
  const direction = useDirection();
  const length = end === null ? 0 : end - start;
  const usable = length > 0 && Number.isFinite(length);
  const inside = (place: number) => Math.min(start + length, Math.max(start, place || 0));

  const [dragged, setDragged] = useState<number | null>(null);
  // Another recording in mid-drag: the slider lets go without a word.
  if (!usable && dragged !== null) setDragged(null);
  /** The place that was last chosen here, while the slider has the focus. */
  const [spoken, setSpoken] = useState<number | null>(null);
  const [keyed, setKeyed] = useState(false);

  const dragging = usable && dragged !== null;
  const shown = usable ? inside(dragging ? dragged : time) : start;

  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** Where the recording was when the drag began, to go back to. */
  const before = useRef(0);
  const givenUp = useRef(false);
  /** Whether the drag has already led somewhere. */
  const moved = useRef(false);
  const latest = useRef({ onSeek, onPreview });
  useIsomorphicLayoutEffect(() => {
    latest.current = { onSeek, onPreview };
  });

  const preview = dragging ? shown : null;
  const told = useRef<number | null>(null);
  // Before the next effect, which forgets that there was a drag.
  useEffect(() => {
    if (usable) return;
    clearTimeout(timer.current);
    // The pointer may still be down when the next recording is ready: that drag was for the last one.
    if (told.current !== null) givenUp.current = true;
  }, [usable]);
  useEffect(() => {
    if (told.current === preview) return;
    told.current = preview;
    latest.current.onPreview?.(preview);
  }, [preview]);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      if (told.current !== null) latest.current.onPreview?.(null);
      told.current = null;
    },
    [],
  );

  useEffect(() => {
    if (!dragging) return;
    const giveUp = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || event.isComposing) return;
      event.preventDefault();
      // It ends the drag, not the dialog around it.
      event.stopPropagation();
      givenUp.current = true;
      clearTimeout(timer.current);
      setDragged(null);
      setSpoken(before.current);
      if (moved.current) latest.current.onSeek(before.current);
    };
    window.addEventListener("keydown", giveUp, true);
    return () => window.removeEventListener("keydown", giveUp, true);
  }, [dragging]);

  const seek = (place: number) => {
    setSpoken(place);
    onSeek(place);
  };

  return {
    shown,
    fraction: usable ? (shown - start) / length : 0,
    dragging,
    rootProps: {
      // Two places are finer than a pixel, and shorter to read for whoever asks for the bare number.
      value: Math.round(shown * 100) / 100,
      min: start,
      max: usable ? start + length : start + 1,
      step: length < 60 ? 0.01 : 0.1,
      disabled: !usable,
      onPointerDownCapture: () => {
        givenUp.current = false;
        moved.current = false;
        before.current = time;
        setKeyed(false);
      },
      onValueChange: (place, { reason }) => {
        // Of a key and of a screen reader's own gesture the end is told as well, at once.
        if (givenUp.current || (reason !== "drag" && reason !== "track-press")) return;
        setDragged(place);
        setSpoken(place);
        clearTimeout(timer.current);
        if (settle === undefined) return;
        timer.current = setTimeout(() => {
          moved.current = true;
          latest.current.onSeek(place);
        }, settle);
      },
      onValueCommitted: (place) => {
        clearTimeout(timer.current);
        if (givenUp.current) return;
        setDragged(null);
        seek(place);
      },
    },
    thumbProps: {
      "data-keyed": keyed ? "" : undefined,
      // While it has the focus the text stands still, or a screen reader would say every second.
      "aria-valuetext": usable ? text(spoken ?? shown) : undefined,
      onFocus: () => setSpoken(shown),
      onBlur: () => {
        setSpoken(null);
        setKeyed(false);
      },
      onKeyDown: (event: BaseUIKeyboardEvent) => {
        // The browser's own, such as Alt and an arrow for the page before.
        if (event.altKey || event.ctrlKey || event.metaKey) {
          event.preventBaseUIHandler?.();
          return;
        }
        const tenth = length / 10;
        const arrow = event.shiftKey ? tenth : Math.min(STEP, tenth);
        const forward = direction === "rtl" ? -1 : 1;
        const ways = new Map([
          ["ArrowRight", shown + arrow * forward],
          ["ArrowLeft", shown - arrow * forward],
          ["ArrowUp", shown + arrow],
          ["ArrowDown", shown - arrow],
          ["PageUp", shown + tenth],
          ["PageDown", shown - tenth],
          ["Home", start],
          ["End", start + length],
        ]);
        const place = ways.get(event.key);
        if (place === undefined) return;
        // The slider's own step is as fine as a pointer needs it.
        event.preventBaseUIHandler?.();
        event.preventDefault();
        event.stopPropagation();
        setKeyed(true);
        if (usable) seek(inside(place));
      },
    },
  };
}
