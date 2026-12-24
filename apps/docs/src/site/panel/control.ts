/** One control of a piece's live panel: what it sets, and how. No React, so that scripts can read it. */
export interface Control {
  /** The part that takes the value: "SelectTrigger". */
  part: string;
  prop: string;
  kind: "switch" | "chips" | "select" | "slider" | "number" | "text" | "colors" | "presets";
  /** What the scene gives, or else the default. */
  start: unknown;
  /** From the row of the props table. With this value the prop is left out of the code. */
  default?: unknown;
  options?: readonly (string | number)[];
  range?: readonly [min: number, max: number, step: number];
  /** The component reads the prop once, so a new value starts the scene again. */
  remount?: true;
}
