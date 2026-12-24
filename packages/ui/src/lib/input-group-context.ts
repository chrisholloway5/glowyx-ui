/**
 * What an Input Group tells the parts in it. Character Count reads it too, so it isn't in the
 * component's file. Kept free of "use client" so any module can import it.
 */
import { createContext } from "react";
import type { FieldSize } from "./field-styles.js";

export interface InputGroupValue {
  size: FieldSize;
  /** What the group's own props say, for its input. */
  own: { disabled: boolean; readOnly: boolean };
  /** The same, or what the input says of itself or has from its Field: for the parts beside it. */
  now: { disabled: boolean; readOnly: boolean };
  /** The ids of the texts that describe the input. */
  descriptions: readonly string[];
  /** Adds the id of a text that describes the input, and returns how to take it away. */
  describe: (id: string) => () => void;
  /** How the input tells the group its state. */
  report: (state: InputGroupValue["now"]) => void;
}

const free = { disabled: false, readOnly: false };

/** Outside a group, the parts work alone. */
export const InputGroupContext = createContext<InputGroupValue>({
  size: "md",
  own: free,
  now: free,
  descriptions: [],
  describe: () => () => {},
  report: () => {},
});
