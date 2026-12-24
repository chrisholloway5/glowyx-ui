/**
 * What the parts of popover-layout.tsx tell the PopoverContent around them, so that an app that uses
 * none of them doesn't load them. Kept free of "use client" so any module can import it.
 */
import { createContext, type MutableRefObject } from "react";

export interface PopoverLayoutValue {
  /** Makes room for an arrow that stays this many pixels clear of the corners. `null` for none. */
  setArrowPadding: (padding: number | null) => void;
  /** Finds what gets the focus first. Empty while that is the first thing Tab reaches. */
  firstFocus: MutableRefObject<((popup: Element) => HTMLElement | undefined) | null>;
}

export const PopoverLayoutContext = createContext<PopoverLayoutValue | null>(null);
