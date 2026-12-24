/**
 * The sums behind a slider: where a value stands, which value a pointer or a key means, and what the
 * slider tells the parts of Slider Scale. Kept free of "use client" so any module can import it.
 */
import type { Slider as BaseSlider } from "@base-ui/react/slider";
import { createContext } from "react";

/**
 * Uneven steps. A list of stops at equal distances, with even steps between two of them, or two
 * functions of your own. A position is 0 at the start of the slider and 1 at its end.
 */
export type SliderScale =
  | readonly number[]
  | {
      toValue: (position: number) => number;
      toPosition: (value: number) => number;
    };

export type SliderDetails = BaseSlider.Root.ChangeEventDetails;
export type SliderCommitDetails = BaseSlider.Root.CommitEventDetails;

/** A mark that stands on the slider. */
export interface SliderMarkEntry {
  value: number;
  /** What a screen reader says for the value in place of the number. */
  text: string | undefined;
  /** Whether the thumb stops at such marks only. */
  snap: boolean;
}

export interface SliderContextValue {
  values: readonly number[];
  min: number;
  max: number;
  step: number;
  /** Where the fill begins. */
  startPoint: number | undefined;
  vertical: boolean;
  format: Intl.NumberFormatOptions | undefined;
  locale: Intl.LocalesArgument | undefined;
  /** From 0 to 1. */
  position: (value: number) => number;
  /** The value that a slider may have which is nearest to this one. */
  nearest: (value: number) => number;
  formatted: (value: number) => string;
  /** A mark's words, or the formatted number. */
  textOf: (value: number) => string;
  /** The name of a thumb, as far as it is known. */
  nameOf: (index: number) => string | undefined;
  /** Moves one thumb. `false` when the owner said no, or nothing changed. */
  change: (index: number, value: number, details: SliderDetails) => boolean;
  commit: (details: SliderCommitDetails) => void;
  addMark: (mark: SliderMarkEntry) => () => void;
  setLabel: (text: string | undefined) => void;
}

export const SliderContext = createContext<SliderContextValue | null>(null);

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);
/** Without the dust of binary fractions: 0.30000000000000004 is 0.3. */
const tidy = (value: number) => Number(value.toPrecision(12));

/** `toPosition` and `toValue` of a list of stops. */
function betweenStops(stops: readonly number[]) {
  const last = stops.length - 1;
  const at = (index: number) => stops[index] as number;
  return {
    toPosition(value: number) {
      let i = 0;
      while (i < last - 1 && value >= at(i + 1)) i++;
      const length = at(i + 1) - at(i);
      return (i + (length ? (value - at(i)) / length : 0)) / last;
    },
    toValue(position: number) {
      const i = clamp(Math.floor(position * last), 0, last - 1);
      return at(i) + (position * last - i) * (at(i + 1) - at(i));
    },
  };
}

export interface SliderMathOptions {
  min: number;
  max: number;
  step: number;
  largeStep: number;
  scale: SliderScale | undefined;
  /** The only values there are, in order. Empty when every step will do. */
  stops: readonly number[];
}

export function sliderMath({ min, max, step: asked, largeStep, scale, stops }: SliderMathOptions) {
  const step = asked > 0 ? asked : 1;
  const uneven = scale && ("toValue" in scale ? scale : scale.length > 1 && betweenStops(scale));

  /** From 0 to 1, in so few digits that a server and a browser agree on them. */
  const position = (value: number) => {
    const at = uneven ? uneven.toPosition(value) : (value - min) / (max - min);
    return Number(clamp(at || 0, 0, 1).toFixed(5));
  };

  const toStep = (value: number) =>
    clamp(tidy(Math.round((value - min) / step) * step + min), min, max);

  const nearest = (value: number) => {
    if (stops.length === 0) return toStep(value);
    const at = position(value);
    // By how it looks: halfway between 128 and 1,024 on the track belongs to neither.
    return stops.reduce((best, stop) =>
      Math.abs(position(stop) - at) < Math.abs(position(best) - at) ? stop : best,
    );
  };

  /**
   * The smallest of 1, 2, 5, 10, 20, 50 … steps that moves the thumb by `share` of the slider. So a
   * step is 10 near 200 and 1,000 near 20,000.
   */
  const roundStep = (value: number, direction: 1 | -1, share: number) => {
    const from = position(value);
    for (let unit = step; ; unit *= 10) {
      for (const size of [unit, unit * 2, unit * 5]) {
        const to = value + direction * size;
        if (to <= min || to >= max || Math.abs(position(to) - from) >= share) return size;
      }
    }
  };

  /** Where one press of an arrow key leads, or of Page Up and Page Down. */
  const byKey = (value: number, direction: 1 | -1, large: boolean): number => {
    if (stops.length > 0) {
      const ahead = stops.filter((stop) => (stop - value) * direction > 0);
      if (direction < 0) ahead.reverse();
      const next = ahead[0] ?? value;
      if (!large) return next;
      const far = nearest(value + direction * largeStep);
      return (far - next) * direction > 0 ? far : next;
    }
    if (!uneven) return toStep(value + direction * (large ? largeStep : step));
    const size = roundStep(value, direction, large ? 0.1 : 0.01);
    const whole = value / size;
    // To the next round number. 1e-9 for a value that is one already.
    const next = toStep(
      (direction > 0 ? Math.floor(whole + 1e-9) + 1 : Math.ceil(whole - 1e-9) - 1) * size,
    );
    return (next - value) * direction > 0 ? next : toStep(value + direction * step);
  };

  /** The value under a pointer. */
  const atPosition = (at: number): number => {
    if (at <= 0 || at >= 1) return nearest(at <= 0 ? min : max);
    const value = uneven ? uneven.toValue(at) : min + at * (max - min);
    if (stops.length > 0 || !uneven) return nearest(value);
    const size = roundStep(value, 1, 0.0025);
    return toStep(Math.round(value / size) * size);
  };

  /**
   * The step Base UI counts in while we choose the values: so fine that every movement of a pointer
   * reaches us, and a part of `step`, as the browser rounds an input's value to its step.
   */
  let fine = step;
  if ((uneven || stops.length > 0) && max > min) {
    const isOnGrid = (value: number, size: number) =>
      Math.abs(Math.round((value - min) / size) - (value - min) / size) < 1e-6;
    while ((max - min) / fine < 1e5 || !stops.every((stop) => isOnGrid(stop, fine))) {
      if (fine < 1e-9 * (max - min)) break;
      fine = tidy(fine / 10);
    }
  }

  return { uneven: Boolean(uneven), position, nearest, byKey, atPosition, fine };
}

/** Moves one thumb and pushes the others along, so that they stay in order and `gap` apart. */
export function moveThumb(
  values: readonly number[],
  index: number,
  value: number,
  { min, max, gap, push }: { min: number; max: number; gap: number; push: boolean },
): number[] {
  const last = values.length - 1;
  const low = push ? min + index * gap : (values[index - 1] ?? min - gap) + gap;
  const high = push ? max - (last - index) * gap : (values[index + 1] ?? max + gap) - gap;
  const next = [...values];
  next[index] = tidy(clamp(value, low, Math.max(low, high)));
  if (!push) return next;
  for (let i = index + 1; i <= last; i++) {
    next[i] = Math.max(next[i] as number, tidy((next[i - 1] as number) + gap));
  }
  for (let i = index - 1; i >= 0; i--) {
    next[i] = Math.min(next[i] as number, tidy((next[i + 1] as number) - gap));
  }
  return next;
}

/** For CSS: the middle of a thumb at a position from 0 to 1. A thumb stays inside the track at its ends. */
export const sliderPoint = (position: number) =>
  `calc(var(--glowyx-slider-inset) + (100% - 2 * var(--glowyx-slider-inset)) * ${position})`;
