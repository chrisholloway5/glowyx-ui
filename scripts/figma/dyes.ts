/**
 * Finds out which variable a value on the page came from. Every variable gets a value of its own that
 * nothing else has, a dye, and what then turns up in a computed style says which variable it was. The
 * browser itself does the work this way: what a rule, a layer, a fallback or a `color-mix()` makes of
 * it counts just as it does for people. Reading the sheets' rules would mean doing all of that again.
 *
 * All variables are dyed at once. The one nearest to the element shows, which is the one a designer
 * wants to know: `var(--glowyx-button-radius, var(--glowyx-radius-control, …))` gives the button's. But
 * a component may fall back on another value for each of its sizes, and the variable has only one. For
 * those there is a second coat, which leaves the components' own variables out: then the next one shows.
 */
import type { Token } from "../theme/tokens.ts";
import { rgbaOf } from "./colours.ts";

export interface FoundColour {
  /** Without its dashes. */
  name: string;
  /** Less than 1 when it was thinned: `color-mix(in oklab, var(--primary) 10%, transparent)`. */
  alpha: number;
}

/** What to set on the root. */
export interface Coat {
  /** For the colours and the shadows. */
  colours: Readonly<Record<string, string>>;
  /** Twice for lengths and weights, with other values: a sum of two dyes may look like a third. */
  sizes: readonly [Readonly<Record<string, string>>, Readonly<Record<string, string>>];
}

export interface Dyes {
  /** One of all variables, and one of those that components share. */
  coats: readonly [all: Coat, shared: Coat];
  /** The variable that gave a computed colour, or undefined when several did or none. */
  colour(css: string): FoundColour | undefined;
  /** The variable that gave a length in the two runs. `whole`: the browser cuts it to whole pixels, as for a border. */
  size(first: number, second: number, whole?: boolean): string | undefined;
  /** The same for a weight. */
  weight(first: number, second: number): string | undefined;
}

/** Red, green and blue in steps that no rounding brings together. */
const STEP = 12;
const LEVELS = 20;
/** Lengths on the browser's grid of 1/64 pixel, large enough to tell and small enough to lay out. */
const LEAST = 16;
const SLOTS = 12_000;

/** Numbers that look like chance and are the same in each run. */
function shuffled(seed: number): () => number {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 2 ** 32;
  };
}

function distinct(names: readonly string[], seed: number, count: number): Map<string, number> {
  const next = shuffled(seed);
  const taken = new Set<number>();
  return new Map(
    names.map((name) => {
      let slot = Math.floor(next() * count);
      while (taken.has(slot)) slot = (slot + 1) % count;
      taken.add(slot);
      return [name, slot];
    }),
  );
}

const isWeight = ({ name, type }: Token) => type === "number" && /(^|-)weight$/.test(name);

/** `own`: the variables that belong to one component each. */
export function makeDyes(tokens: readonly Token[], own: ReadonlySet<string> = new Set()): Dyes {
  const of = (is: (token: Token) => boolean) => tokens.filter(is).map(({ name }) => name);
  const painted = of(({ type }) => type === "color");
  const shadows = of(({ type }) => type === "shadow");
  const colourSlots = distinct([...painted, ...shadows], 7, LEVELS ** 3);
  const levels = (slot: number) =>
    [slot % LEVELS, Math.floor(slot / LEVELS) % LEVELS, Math.floor(slot / LEVELS ** 2)].map(
      (level) => 10 + level * STEP,
    );
  const colourOf = new Map([...colourSlots].map(([name, slot]) => [slot, name]));

  const lengths = of(({ type }) => type === "size" || type === "radius");
  const weights = of(isWeight);
  const runs = [11, 23].map((seed) => ({
    lengths: new Map(
      [...distinct(lengths, seed, SLOTS)].map(([name, slot]) => [name, LEAST + slot / 64]),
    ),
    weights: new Map([...distinct(weights, seed, 700)].map(([name, slot]) => [name, 150 + slot])),
  }));
  type Has = (entry: readonly [name: string, dye: number]) => boolean;
  const set = ({ lengths, weights }: (typeof runs)[number], has: Has) =>
    Object.fromEntries([
      ...[...lengths].filter(has).map(([name, value]) => [`--${name}`, `${value}px`]),
      ...[...weights].filter(has).map(([name, value]) => [`--${name}`, String(value)]),
    ]);
  const [a, b] = runs as [(typeof runs)[number], (typeof runs)[number]];
  const only = (names: string[]) => (names.length === 1 ? names[0] : undefined);

  const coat = (has: Has): Coat => ({
    colours: Object.fromEntries(
      [...colourSlots].filter(has).map(([name, slot]) => {
        const paint = `rgb(${levels(slot).join(" ")})`;
        return [`--${name}`, shadows.includes(name) ? `0 0 0 1px ${paint}` : paint];
      }),
    ),
    sizes: [set(a, has), set(b, has)],
  });

  return {
    coats: [coat(() => true), coat(([name]) => !own.has(name))],
    colour(css) {
      const [red, green, blue, alpha] = rgbaOf(css);
      if (alpha < 0.002) return undefined;
      const slots = [red, green, blue].map((part) => (part * 255 - 10) / STEP);
      const near = slots.every(
        (slot) => Math.abs(slot - Math.round(slot)) < 0.2 && slot > -0.5 && slot < LEVELS - 0.5,
      );
      const [r = 0, g = 0, b = 0] = slots.map(Math.round);
      const name = near ? colourOf.get(r + g * LEVELS + b * LEVELS ** 2) : undefined;
      return name === undefined ? undefined : { name, alpha };
    },
    size(first, second, whole = false) {
      const fits = (dye: number | undefined, value: number) =>
        dye !== undefined && Math.abs((whole ? Math.floor(dye) : dye) - value) < 0.006;
      if (first === second) return undefined;
      return only(
        lengths.filter(
          (name) => fits(a.lengths.get(name), first) && fits(b.lengths.get(name), second),
        ),
      );
    },
    weight(first, second) {
      if (first === second) return undefined;
      return only(
        weights.filter((name) => a.weights.get(name) === first && b.weights.get(name) === second),
      );
    },
  };
}
