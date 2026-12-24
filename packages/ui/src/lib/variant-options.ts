import type { MoneyAmount } from "./money.js";

/** Something people choose about a product, such as its colour. */
export interface ProductOption {
  /** Its key in the options of each variant: "Colour". */
  name: string;
  /** What people read, when it isn't the name. */
  label?: string | undefined;
  values: readonly {
    value: string;
    /** What people read, when it isn't the value. */
    label?: string | undefined;
    /** Any CSS colour, or two or more for a thing of several colours. */
    color?: string | readonly string[] | undefined;
    /** The address of a picture. */
    image?: string | undefined;
  }[];
}

/** One thing in the stock: a red shirt in XL. Give yours more fields, they come back typed. */
export interface ProductVariant {
  id: string;
  /** The value of each option, by the option's name. */
  options: Readonly<Record<string, string>>;
  /** `false` when it is sold out. Default `true`. */
  available?: boolean | undefined;
  price?: MoneyAmount | undefined;
}

/** What is chosen so far, by the option's name. */
export type ChosenOptions = Readonly<Record<string, string | null | undefined>>;

/** "sold-out" is made and out of stock, "missing" was never made. */
export type OptionState = "available" | "sold-out" | "missing";

interface Row {
  position: number;
  options: Readonly<Record<string, string>>;
  available: boolean;
}

interface Index {
  names: string[];
  rows: Row[];
  /** The first variant of each combination. */
  exact: Map<string, Row>;
  /** The rows that have a value, by name and value. */
  having: Map<string, Row[]>;
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function inDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
}

const keyOf = (...parts: readonly (string | null | undefined)[]) => JSON.stringify(parts);

// A shop sends up to 2,000 variants, and a picker asks again at every press.
const indexes = new WeakMap<readonly ProductVariant[], Index>();

function indexOf(variants: readonly ProductVariant[]): Index {
  const known = indexes.get(variants);
  if (known) return known;
  const names = [...new Set(variants.flatMap(({ options }) => Object.keys(options)))];
  const index: Index = { names, rows: [], exact: new Map(), having: new Map() };
  const twice: string[] = [];
  variants.forEach(({ id, options, available = true }, position) => {
    const key = keyOf(...names.map((name) => options[name]));
    if (index.exact.has(key)) {
      twice.push(id);
      return;
    }
    const row = { position, options, available };
    index.rows.push(row);
    index.exact.set(key, row);
    for (const [name, value] of Object.entries(options)) {
      const place = keyOf(name, value);
      const rows = index.having.get(place);
      if (rows) rows.push(row);
      else index.having.set(place, [row]);
    }
  });
  if (twice.length > 0 && inDevelopment()) {
    console.warn(
      `Variant options: ${twice.slice(0, 3).join(", ")}${twice.length > 3 ? ` and ${twice.length - 3} more` : ""} can't be chosen, because an earlier variant has the same options.`,
    );
  }
  indexes.set(variants, index);
  return index;
}

/**
 * The variant with exactly these options, or `undefined` when one isn't chosen yet or there is no such
 * variant. Hand in the same list each time, and a new one when something in it changes.
 */
export function findVariant<V extends ProductVariant>(
  variants: readonly V[],
  chosen: ChosenOptions,
): V | undefined {
  const { names, exact } = indexOf(variants);
  const row = exact.get(keyOf(...names.map((name) => chosen[name])));
  return row && variants[row.position];
}

/**
 * For each value of each option, by name and value: whether it can be had together with what is chosen
 * in the other options. With no variants at all everything is available, as for goods made to order.
 */
export function optionStates(
  options: readonly ProductOption[],
  variants: readonly ProductVariant[],
  chosen: ChosenOptions,
): Record<string, Record<string, OptionState>> {
  const { rows, having } = indexOf(variants);
  const states: Record<string, Record<string, OptionState>> = {};
  for (const { name, values } of options) {
    const others = options.flatMap(({ name: other }) => {
      const value = chosen[other];
      return other === name || !value ? [] : [{ name: other, value }];
    });
    // The rarest of the other choices leaves the fewest rows to look at.
    let candidates = rows;
    for (const other of others) {
      const those = having.get(keyOf(other.name, other.value)) ?? [];
      if (those.length < candidates.length) candidates = those;
    }
    const made = new Map<string | undefined, boolean>();
    for (const { options: own, available } of candidates) {
      if (made.get(own[name]) || others.some((other) => own[other.name] !== other.value)) continue;
      made.set(own[name], available);
    }
    states[name] = Object.fromEntries(
      values.map(({ value }) => {
        const available = variants.length === 0 || made.get(value);
        return [value, available ? "available" : available === false ? "sold-out" : "missing"];
      }),
    );
  }
  return states;
}

/**
 * The variant to go to when the value just chosen doesn't go with the others. It has that value and as
 * many of the others as there can be; of two that keep as many, the one that gives up a later option,
 * then one in stock, then the first in the list. `undefined` when nothing is made in that value.
 */
export function nearestVariant<V extends ProductVariant>(
  variants: readonly V[],
  options: readonly ProductOption[],
  chosen: ChosenOptions,
  changedName: string,
): V | undefined {
  const { having } = indexOf(variants);
  const others = options.filter(({ name }) => name !== changedName && chosen[name]);
  let best: Row | undefined;
  let bestScore = -1;
  for (const row of having.get(keyOf(changedName, chosen[changedName])) ?? []) {
    let [kept, early] = [0, 0];
    for (const { name } of others) {
      const same = row.options[name] === chosen[name];
      kept += same ? 1 : 0;
      early = early * 2 + (same ? 1 : 0);
    }
    const score = (kept * 2 ** others.length + early) * 2 + (row.available ? 1 : 0);
    if (score > bestScore) [best, bestScore] = [row, score];
  }
  return best && variants[best.position];
}
