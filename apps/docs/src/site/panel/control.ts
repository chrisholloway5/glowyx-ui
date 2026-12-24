/** One control of a piece's live panel: what it sets, and how. No React, so that scripts can read it. */
export interface Control {
  /** The part that takes the value: "SelectTrigger". */
  part: string;
  /** Its prop, or "children" for the words between its tags. */
  prop: string;
  kind: "switch" | "chips" | "select" | "slider" | "number" | "text" | "colors" | "presets";
  /** What the control shows at first: what the scene gives, or else the default. A preset's is its name. */
  start?: unknown;
  /** From the row of the props table. With this value the prop is left out of the code. */
  default?: unknown;
  options?: readonly ControlOption[];
  range?: readonly [min: number, max: number, step: number];
  /** For a number without a range. */
  step?: number;
  /** For presets, by name: the value, and its code. */
  presets?: Readonly<Record<string, readonly [value: unknown, code: string]>>;
  /** The component reads the prop once, so a new value starts the scene again. */
  remount?: true;
  /** Behind "8 more": there are others that show more. */
  folded?: true;
}

export type ControlOption = string | number | boolean;

/** The words between a part's tags. They have no row in the props table. */
export const TEXT = "children";

/** The `id` of what takes the focus in a control. */
export const controlId = (part: string, prop: string): string => `control-${part}-${prop}`;

export const keyOf = ({ part, prop }: Pick<Control, "part" | "prop">): string => `${part}.${prop}`;

/** Whether two values of a control are the same: lists by what they hold. */
export function same(a: unknown, b: unknown): boolean {
  return Array.isArray(a) && Array.isArray(b)
    ? a.length === b.length && a.every((item, index) => item === b[index])
    : a === b;
}

/** What each part is given in place of what the scene says, by part and prop. `undefined` takes a prop away. */
export type Given = Readonly<Record<string, Readonly<Record<string, unknown>>>>;

/** What a control shows, by `keyOf`. */
export type Values = Readonly<Record<string, unknown>>;

/** The values that differ from how the panel opened, as the parts take them. */
export function givenBy(controls: readonly Control[], values: Values): Given {
  const given: Record<string, Record<string, unknown>> = {};
  for (const control of controls) {
    const key = keyOf(control);
    if (!(key in values) || same(values[key], control.start)) continue;
    const value = values[key];
    given[control.part] ??= {};
    const own = given[control.part] as Record<string, unknown>;
    if (control.presets) own[control.prop] = control.presets[value as string]?.[0];
    // At its default a prop says nothing, so the code leaves it out.
    else own[control.prop] = same(value, control.default) ? undefined : value;
  }
  return given;
}

/** The code of what `givenBy` can't print by itself: the presets that are chosen. */
export function writtenBy(controls: readonly Control[], values: Values): Record<string, string> {
  return Object.fromEntries(
    controls.flatMap((control) => {
      const preset = control.presets?.[values[keyOf(control)] as string];
      return preset ? [[keyOf(control), preset[1]]] : [];
    }),
  );
}
