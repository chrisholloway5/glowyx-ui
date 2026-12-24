import { createContext } from "react";
import type { DatePresetOption } from "./date-periods.js";
import type { DateRange, PlainDate } from "./date-utils.js";

/** What a picker tells the Date Presets inside it, so that they need no props of their own. */
export interface DatePresetsLink {
  /** What is chosen. For a single day both ends are the same. */
  value: DateRange | null;
  /** Somebody chose a preset. `range` is cut to `min` and `max` already. */
  onValueChange: (range: DateRange, preset: DatePresetOption) => void;
  /** Somebody chose "Custom". */
  onCustom?: (() => void) | undefined;
  min?: PlainDate | undefined;
  max?: PlainDate | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
}

/**
 * How a picker wires the Date Presets in its popup. A prop of theirs wins over what is in it, but
 * handlers of both run.
 * Kept free of "use client" so any module can import it.
 */
export const DatePresetsLinkContext = createContext<DatePresetsLink | null>(null);
