import type { Item, Variants, VariantValue } from "./item.ts";

/** One value of each axis. */
export type Combination = Readonly<Record<string, VariantValue>>;

type Exception = NonNullable<Variants["except"]>[number];

/** Whether an exception leaves a combination out: every axis it names has one of its values. */
const leavesOut = ({ when }: Exception, combination: Combination) =>
  Object.entries(when).every(([axis, values]) => values.includes(combination[axis] ?? ""));

function every({ axes }: Variants): Combination[] {
  return Object.entries(axes).reduce<Combination[]>(
    (made, [axis, values]) =>
      made.flatMap((combination) => values.map((value) => ({ ...combination, [axis]: value }))),
    [{}],
  );
}

/** Every combination that makes sense. The last axis changes first. */
export function combinations(variants: Variants): Combination[] {
  return every(variants).filter(
    (combination) => !variants.except?.some((exception) => leavesOut(exception, combination)),
  );
}

/** What a combination is called: "outline, sm, loading". A switch reads "area" or "no area". */
export function combinationName(combination: Combination): string {
  return Object.entries(combination)
    .map(([axis, value]) => {
      if (typeof value === "boolean") return value ? axis : `no ${axis}`;
      return typeof value === "number" ? `${axis} ${value}` : value;
    })
    .join(", ");
}

/** What a piece adds to the number of components and variants: each look that its page draws. */
export function countLooks(item: Item): number {
  if (!("variants" in item)) return 0;
  return item.variants ? combinations(item.variants).length : 1;
}

/** What the types can't see: values given twice, and exceptions that name nothing or leave nothing. */
export function variantProblems(variants: Variants): string[] {
  const problems: string[] = [];
  for (const [axis, values] of Object.entries(variants.axes)) {
    if (new Set(values).size < values.length) problems.push(`the axis "${axis}" has a value twice`);
  }
  const all = every(variants);
  for (const exception of variants.except ?? []) {
    for (const [axis, values] of Object.entries(exception.when)) {
      const known = variants.axes[axis];
      if (!known) problems.push(`an exception names "${axis}", which is no axis`);
      for (const value of known ? values : []) {
        if (!known?.includes(value)) problems.push(`the axis "${axis}" has no value "${value}"`);
      }
    }
    if (Object.keys(exception.when).length === 0) problems.push("an exception names no axis");
  }
  if (all.length > 0 && combinations(variants).length === 0) {
    problems.push("the exceptions leave no combination");
  }
  return problems;
}
