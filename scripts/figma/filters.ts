/** What a sheet's `filter` does to an element with all in it, as far as Figma can show the same. */
import type { Rgba } from "../../apps/figma/src/kit.ts";
import { type CssShadow, shadowsOf } from "./colours.ts";

const changes = ["grayscale", "saturate", "brightness", "contrast", "invert", "opacity"] as const;
type Change = (typeof changes)[number];

/** What becomes of a colour, one change after another. */
export type Tint = readonly (readonly [change: Change, amount: number])[];

export interface Filter {
  tint: Tint;
  /** The shadows of all there is to see. Their blur is counted as in Figma and in a `box-shadow`. */
  drops: CssShadow[];
  blur: number;
  /** It does something that Figma has nothing for. */
  strange?: true;
}

/** A share: "0.25" or "25%". */
const share = (text: string) =>
  text === "" ? 1 : text.endsWith("%") ? Number.parseFloat(text) / 100 : Number(text);

/** The parts of a computed `filter`: "saturate(0.25) blur(4px)". */
export function filterOf(css: string): Filter {
  const filter: Filter = { tint: [], drops: [], blur: 0 };
  if (css === "" || css === "none") return filter;
  const tint: [Change, number][] = [];
  for (const [, name = "", inside = ""] of css.matchAll(
    /([a-z-]+)\(((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)/g,
  )) {
    const change = changes.find((one) => one === name);
    if (change) tint.push([change, share(inside.trim())]);
    else if (name === "blur") filter.blur += 2 * (Number.parseFloat(inside) || 0);
    else if (name === "drop-shadow")
      // The sheet gives the width of the blur's bell, and everywhere else it is twice that.
      filter.drops.push(...shadowsOf(inside).map((one) => ({ ...one, blur: 2 * one.blur })));
    else filter.strange = true;
  }
  return { ...filter, tint };
}

type Row = readonly [number, number, number];

/** How much of red, green and blue goes into each, with none of the colour left at 0 and all of it at 1. */
const mixed = ([r, g, b]: Row, own: number): readonly [Row, Row, Row] => {
  const less = (part: number, more: number) => part * (1 - own) + more * own;
  return [
    [less(r, 1), less(g, 0), less(b, 0)],
    [less(r, 0), less(g, 1), less(b, 0)],
    [less(r, 0), less(g, 0), less(b, 1)],
  ];
};
const held = (x: number) => Math.round(Math.min(1, Math.max(0, x)) * 1e4) / 1e4;

/** A colour behind a filter. The numbers are those of the Filter Effects standard. */
export function tinted(colour: Rgba, tint: Tint): Rgba {
  let [r, g, b, a] = colour;
  const each = (change: (part: number) => number) => {
    [r, g, b] = [r, g, b].map((part) => held(change(part))) as [number, number, number];
  };
  for (const [change, amount] of tint) {
    if (change === "opacity") a = held(a * Math.min(1, amount));
    else if (change === "brightness") each((part) => part * amount);
    else if (change === "contrast") each((part) => part * amount + (1 - amount) / 2);
    else if (change === "invert") {
      const all = Math.min(1, amount);
      each((part) => part * (1 - 2 * all) + all);
    } else {
      const rows =
        change === "grayscale"
          ? mixed([0.2126, 0.7152, 0.0722], 1 - Math.min(1, amount))
          : mixed([0.213, 0.715, 0.072], amount);
      [r, g, b] = rows.map(([x, y, z]) => held(x * r + y * g + z * b)) as [number, number, number];
    }
  }
  return [r, g, b, a];
}
