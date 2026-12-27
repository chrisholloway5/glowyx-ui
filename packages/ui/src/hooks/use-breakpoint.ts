"use client";

import { useMemo } from "react";
import { mediaStore } from "../lib/media-store.js";
import { useStore } from "../lib/use-store.js";

/** Tailwind's own widths, from which on a class such as `md:flex` holds. */
export const breakpoints = {
  sm: "40rem",
  md: "48rem",
  lg: "64rem",
  xl: "80rem",
  "2xl": "96rem",
} as const;

type TailwindName = keyof typeof breakpoints;

/** The largest of Tailwind's widths that is reached, or `"base"` below the smallest. */
export type Breakpoint = "base" | TailwindName;

export interface UseBreakpointOptions<Name extends string = TailwindName> {
  /** The widths of your theme by name, in rem, em or px and in any order. Default `breakpoints`. */
  breakpoints?: Readonly<Record<Name, string>> | undefined;
  /** The answer on a server and while its page is hydrated. Default `"base"`. */
  server?: Name | "base" | undefined;
}

/** The same options with widths of one's own, whose names are read from the record alone. */
type OwnWidths<Widths> = {
  breakpoints: Widths;
  server?: (keyof Widths & string) | "base" | undefined;
};

/** A width in px, to sort by. In a media query, rem and em are the browser's own font size. */
const inPixels = (width: string) =>
  Number.parseFloat(width) * (/r?em\s*$/i.test(width) ? 16 : 1) || 0;

/** One media query for each width, so that a render comes with a border crossed, not with a pixel. */
function widthStore(widths: [name: string, width: string][]) {
  const stores = widths
    .sort(([, a], [, b]) => inPixels(b) - inPixels(a))
    .map(([name, width]) => ({ name, store: mediaStore(`(min-width: ${width})`) }));
  return {
    subscribe(onChange: () => void) {
      const stops = stores.map(({ store }) => store.subscribe(onChange));
      return () => {
        for (const stop of stops) stop();
      };
    },
    largest: () => stores.find(({ store }) => store.matches())?.name ?? "base",
  };
}

function useLargest(widths: [name: string, width: string][], server: string): string {
  // The text stands for the widths: a record written in the render is another object each time.
  const key = JSON.stringify(widths);
  const { subscribe, largest } = useMemo(() => widthStore(JSON.parse(key)), [key]);
  return useStore(subscribe, largest, () => server);
}

/**
 * The name of the largest width the window has reached, for numbers and props that CSS can't take.
 * To show, hide or lay out something, take Tailwind's classes: they are right before a script runs.
 */
export function useBreakpoint<Widths extends Readonly<Record<string, string>>>(
  options: OwnWidths<Widths>,
): (keyof Widths & string) | "base";
export function useBreakpoint(options?: UseBreakpointOptions): Breakpoint;
export function useBreakpoint(options: UseBreakpointOptions<string> = {}): string {
  const { breakpoints: widths = breakpoints, server = "base" } = options;
  return useLargest(Object.entries(widths), server);
}

/**
 * The value for the present width: that of the largest name reached which has one. It renders only
 * where the window crosses a width that is named.
 */
export function useBreakpointValue<T, Widths extends Readonly<Record<string, string>>>(
  values: { base: T } & { readonly [Name in keyof Widths]?: T | undefined },
  options: OwnWidths<Widths>,
): T;
export function useBreakpointValue<T>(
  values: { base: T } & { readonly [Name in TailwindName]?: T | undefined },
  options?: UseBreakpointOptions,
): T;
export function useBreakpointValue<T>(
  values: { base: T } & Readonly<Record<string, T | undefined>>,
  options: UseBreakpointOptions<string> = {},
): T {
  const { breakpoints: widths = breakpoints, server = "base" } = options;
  // 0, null and false are values. Only what is missing is a gap.
  const named = Object.entries(widths).filter(([name]) => values[name] !== undefined);
  // The server's own name may have no value: then the next smaller one that has.
  const limit = inPixels((widths as Record<string, string>)[server] ?? "0");
  const [onServer = "base"] =
    named
      .filter(([, width]) => inPixels(width) <= limit)
      .sort(([, a], [, b]) => inPixels(b) - inPixels(a))[0] ?? [];
  return values[useLargest(named, onServer)] as T;
}
