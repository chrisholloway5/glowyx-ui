export interface PropRow {
  type: string;
  default?: string;
  description: string;
  /** For a number: the least and the most that make sense, and the step between. A slider on the page goes by it. */
  range?: readonly [min: number, max: number, step: number];
  /** Set when the component doesn't work without it. Such a prop has no default. */
  required?: true;
}

/** One row per prop of `T`: a prop missing from the docs, or one `T` does not have, fails to compile. */
export type PropDocs<T> = { [K in keyof Required<T>]: PropRow };

export interface PropsTable {
  /** The component the table is for, e.g. "Button". The table is captioned "<component> props". */
  component: string;
  rows: Record<string, PropRow>;
  /** Where the props the table leaves out are documented: shown as "<text> <label>." with label linked. */
  inherits?: { text: string; label: string; href: string };
}
