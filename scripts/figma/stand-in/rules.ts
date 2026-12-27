/** What Figma refuses, as the stand-in refuses it. Each message begins as Figma's own do. */
import type { Effect, Paint, Rgb, VectorPath } from "../../../apps/figma/src/api.ts";

export class Refused extends Error {
  constructor(where: string, why: string) {
    super(`in ${where}: ${why}`);
    this.name = "Refused";
  }
}

const isPart = (value: unknown) => typeof value === "number" && value >= 0 && value <= 1;

export function checkColour(where: string, colour: Rgb, alpha: boolean): void {
  const wanted = alpha ? ["r", "g", "b", "a"] : ["r", "g", "b"];
  const given = Object.keys(colour);
  if (given.some((key) => !wanted.includes(key)) || wanted.some((key) => !given.includes(key)))
    throw new Refused(
      where,
      `a colour needs ${wanted.join(", ")} and nothing else, not ${given.join(", ")}`,
    );
  if (!Object.values(colour).every(isPart))
    throw new Refused(where, `the parts of a colour go from 0 to 1: ${JSON.stringify(colour)}`);
}

export function checkNumber(where: string, value: unknown, least = Number.NEGATIVE_INFINITY): void {
  if (typeof value !== "number" || !Number.isFinite(value) || value < least)
    throw new Refused(where, `${String(value)} is no number of ${least} or more`);
}

export function checkPaints(where: string, paints: unknown): void {
  if (!Array.isArray(paints)) throw new Refused(where, "expected a list of paints");
  for (const paint of paints as Paint[]) {
    if (paint.type === "SOLID") {
      checkColour(where, paint.color, false);
      if (paint.opacity !== undefined && !isPart(paint.opacity))
        throw new Refused(where, `an opacity goes from 0 to 1: ${paint.opacity}`);
    } else if (paint.type === "IMAGE") {
      if (paint.imageHash === null)
        throw new Refused(where, "an image without a hash shows nothing");
    } else {
      if (paint.gradientStops.length < 2) throw new Refused(where, "a gradient needs two stops");
      for (const { position, color } of paint.gradientStops) {
        checkNumber(where, position);
        checkColour(where, color, true);
      }
      const numbers = paint.gradientTransform.flat();
      if (paint.gradientTransform.length !== 2 || numbers.length !== 6)
        throw new Refused(where, "a gradient's transform is two rows of three numbers");
      for (const number of numbers) checkNumber(where, number);
    }
  }
}

export function checkEffects(where: string, effects: unknown): void {
  if (!Array.isArray(effects)) throw new Refused(where, "expected a list of effects");
  for (const effect of effects as Effect[]) {
    checkNumber(where, effect.radius, 0);
    if (!("offset" in effect)) continue;
    if (effect.type === "INNER_SHADOW" && "showShadowBehindNode" in effect)
      throw new Refused(where, "Unrecognized key(s) in object: 'showShadowBehindNode'");
    checkColour(where, effect.color, true);
    checkNumber(where, effect.offset.x);
    checkNumber(where, effect.offset.y);
  }
}

const letters: Record<string, number> = { M: 2, L: 2, Q: 4, C: 6, Z: 0 };

/** Only M, L, Q, C and Z in absolute numbers, with a single space between all parts. */
export function checkPath(where: string, { data, windingRule }: VectorPath): void {
  if (!["NONZERO", "EVENODD", "NONE"].includes(windingRule))
    throw new Refused(where, `no winding rule: ${windingRule}`);
  const words = data.split(" ");
  let at = 0;
  if (words[0] !== "M") throw new Refused(where, `a path begins with M: "${data.slice(0, 20)}"`);
  while (at < words.length) {
    const letter = words[at] ?? "";
    const count = letters[letter];
    if (count === undefined) throw new Refused(where, `Invalid command at ${letter}`);
    const numbers = words.slice(at + 1, at + 1 + count);
    if (
      numbers.length < count ||
      numbers.some((number) => !/^-?\d+(\.\d+)?(e-?\d+)?$/.test(number))
    )
      throw new Refused(
        where,
        `Failed to convert path. ${letter} needs ${count} numbers: ${numbers.join(" ")}`,
      );
    at += count + 1;
  }
}
