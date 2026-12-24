import { type MoneyAmount, multiplyMoney, sumMoney } from "./money.js";

/**
 * The sums and the rules behind Add-on Picker: what is on the plate, what is missing, what is free and
 * what all of it adds to the price.
 * Kept free of "use client" so any module can import it.
 */

/** How many of each option are chosen, by group: `{ toppings: { olives: 1 } }`. What isn't chosen isn't in it. */
export type AddOnChoices = Readonly<Record<string, Readonly<Record<string, number>>>>;

export type AddOnType = "single" | "multiple" | "amounts";
export type AddOnFreeRule = "dearest" | "first";

export interface AddOnGroupRule {
  type: AddOnType;
  min: number;
  max: number | undefined;
  /** So many are free. */
  included: number;
  freeRule: AddOnFreeRule;
  /** The option that opens this group, for one that stands in another. */
  parent: { group: string; option: string } | undefined;
}

export interface AddOnOptionRule {
  price: MoneyAmount | undefined;
  max: number | undefined;
  disabled: boolean;
}

/** All groups of a picker, also those that are closed: a closed one may be needed as soon as it opens. */
export type AddOnRules = ReadonlyMap<
  string,
  { rule: AddOnGroupRule; options: ReadonlyMap<string, AddOnOptionRule> }
>;

type Selection = Readonly<Record<string, number>>;

const has = (selection: Selection | undefined, option: string) =>
  selection !== undefined && Object.hasOwn(selection, option);

/** How many of one option are chosen. */
export function amountOf(choices: AddOnChoices, group: string, option: string): number {
  const selection = Object.hasOwn(choices, group) ? choices[group] : undefined;
  const amount = has(selection, option) ? Number(selection?.[option]) : 0;
  return amount > 0 ? Math.floor(amount) : 0;
}

/** Whether a group can be seen: it stands in no other, or the option that opens it is chosen. */
export function isOpen(rules: AddOnRules, choices: AddOnChoices, group: string): boolean {
  const parent = rules.get(group)?.rule.parent;
  if (!parent) return rules.has(group);
  return amountOf(choices, parent.group, parent.option) > 0 && isOpen(rules, choices, parent.group);
}

/** The choices without what stands in a closed group, isn't known, or is 0. */
export function onThePlate(rules: AddOnRules, choices: AddOnChoices): AddOnChoices {
  const plate: Record<string, Selection> = {};
  for (const [group, selection] of Object.entries(choices)) {
    const options = rules.get(group)?.options;
    if (!options || !isOpen(rules, choices, group)) continue;
    const kept = Object.keys(selection)
      .filter((option) => options.has(option))
      .map((option) => [option, amountOf(choices, group, option)] as const)
      .filter(([, amount]) => amount > 0);
    if (kept.length > 0) plate[group] = Object.fromEntries(kept);
  }
  return plate;
}

/** The choices, and those of closed groups as they were when they closed. */
export function withClosed(
  rules: AddOnRules,
  choices: AddOnChoices,
  before: AddOnChoices,
): AddOnChoices {
  const all = { ...choices };
  for (const [group, selection] of Object.entries(before)) {
    if (!Object.hasOwn(choices, group) && !isOpen(rules, choices, group)) all[group] = selection;
  }
  return all;
}

/** The choices with another amount of one option. What is chosen last stands last. */
export function choose(
  choices: AddOnChoices,
  group: string,
  option: string,
  amount: number,
  type: AddOnType,
): AddOnChoices {
  if (type === "single") return { ...choices, [group]: amount > 0 ? { [option]: 1 } : {} };
  const others = Object.fromEntries(
    Object.entries(choices[group] ?? {}).filter(([each]) => each !== option),
  );
  if (amount <= 0) return { ...choices, [group]: others };
  // One more of what is there already doesn't change its place.
  const selection = has(choices[group], option) ? choices[group] : others;
  return { ...choices, [group]: { ...selection, [option]: amount } };
}

export const countOf = (choices: AddOnChoices, group: string): number =>
  Object.keys(choices[group] ?? {}).reduce(
    (count, option) => count + amountOf(choices, group, option),
    0,
  );

/** How many are missing (less than 0) or too many (more than 0). */
export function offBy({ min, max }: AddOnGroupRule, count: number): number {
  if (count < min) return count - min;
  return max !== undefined && count > max ? count - max : 0;
}

/** The names of the open groups in which something is missing or too much. */
export function wrongGroups(rules: AddOnRules, plate: AddOnChoices): string[] {
  return [...rules]
    .filter(
      ([group, { rule }]) => isOpen(rules, plate, group) && offBy(rule, countOf(plate, group)),
    )
    .map(([group]) => group);
}

/** The most that could be chosen in a group. */
export function mostOf(rules: AddOnRules, group: string): number {
  const { rule, options } = rules.get(group) ?? {};
  if (!rule || !options) return 0;
  const each = [...options.values()].map(({ disabled, max }) => {
    if (disabled) return 0;
    return rule.type === "amounts" ? (max ?? Number.POSITIVE_INFINITY) : 1;
  });
  return rule.type === "single" ? Math.max(0, ...each) : each.reduce((sum, one) => sum + one, 0);
}

/** How many of each option cost nothing. An option without a price, or one that is cheaper, uses up none. */
export function freeOf(
  rules: AddOnRules,
  plate: AddOnChoices,
  group: string,
): ReadonlyMap<string, number> {
  const free = new Map<string, number>();
  const { rule, options } = rules.get(group) ?? {};
  if (!rule?.included || !options) return free;
  const priceOf = (option: string) => Number(options.get(option)?.price ?? 0);
  const chosen = Object.keys(plate[group] ?? {}).filter((option) => priceOf(option) > 0);
  if (rule.freeRule === "dearest") chosen.sort((a, b) => priceOf(b) - priceOf(a));
  let left = rule.included;
  for (const option of chosen) {
    const freed = Math.min(left, amountOf(plate, group, option));
    if (freed > 0) free.set(option, freed);
    left -= freed;
  }
  return free;
}

/**
 * What the choices add to the price, exact to the cent. What is chosen for two of something counts
 * twice.
 */
export function extraOf(rules: AddOnRules, plate: AddOnChoices, currency: string): string {
  /** How often the group is on the plate. */
  const times = (group: string): number => {
    const parent = rules.get(group)?.rule.parent;
    return parent ? amountOf(plate, parent.group, parent.option) * times(parent.group) : 1;
  };
  const amounts = Object.keys(plate).flatMap((group) => {
    const free = freeOf(rules, plate, group);
    return Object.keys(plate[group] ?? {}).map((option) => {
      const paid = amountOf(plate, group, option) - (free.get(option) ?? 0);
      const price = rules.get(group)?.options.get(option)?.price ?? 0;
      return multiplyMoney(price, paid * times(group), currency);
    });
  });
  return sumMoney(amounts, currency);
}
