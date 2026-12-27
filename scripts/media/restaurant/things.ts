import { seeded } from "../../../packages/ui/src/lib/seeded-random.ts";

/** Numbers from 0 to 1 that look thrown and are the same every time. */
export const dice = (seed: string): (() => number) =>
  seeded([...seed].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) | 0, 7));
export const round = (value: number, places = 1): number =>
  Math.round(value * 10 ** places) / 10 ** places;
