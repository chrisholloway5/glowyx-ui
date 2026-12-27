import type { CSSProperties } from "react";

/** The colour of a card, by its place from 0. There are five, and the sixth has the first one again. */
export const paint = (place: number) =>
  ({ "--paint": `var(--tab-${(place % 5) + 1})` }) as CSSProperties;
