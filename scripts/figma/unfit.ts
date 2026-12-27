/** What Figma can't show as it is, and what of a component is left out for it. */
import type { Values } from "./recipes.ts";

/** What makes a look something else than what the browser shows. The rest of what is odd is hardly seen. */
const UNFIT = [
  "a canvas",
  "a video",
  "an iframe",
  "a turned box",
  "a turned picture",
  "a picture that isn't there",
  "turned words",
  "a filter",
  "a mask",
  "a blend mode",
  "letters with a background",
  "upright text",
  "a clip path",
  "a control that the browser draws",
  "a first letter that the lines run round",
  "words that the browser makes as wide as their box",
  "a background that is no plain gradient",
  "dots at the left end of a line",
  "a drawing with",
  "a pattern in a drawing",
  "a box on several lines",
];

/** The reasons to leave a look out, from what was odd about it. */
export const unfit = (odd: Iterable<string>): string[] =>
  [...new Set(odd)].filter((what) => UNFIT.some((one) => what.startsWith(one)));

/** A look that isn't in the kit. */
export interface LeftOut {
  values: Values;
  why: readonly string[];
}

const listed = (words: readonly string[]) =>
  words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;

/**
 * Why a component can't be in the kit: the look that a designer gets first can't be shown, or most of
 * them can't. A single look is no component.
 */
export function wholeLeft(
  left: readonly LeftOut[],
  shown: readonly { values: Values }[],
  usual: Values | undefined,
): string | undefined {
  if (left.length === 0) return undefined;
  const isUsual = ({ values }: LeftOut) =>
    Object.entries(values).every(([axis, value]) => usual?.[axis] === value);
  if (left.length <= shown.length && !left.some(isUsual)) return undefined;
  return [...new Set(left.flatMap(({ why }) => why))].join(", ");
}

/** What a designer is told of the looks that are missing: "Without overflow scroll: Figma has nothing for a mask." */
export function missing(
  left: readonly LeftOut[],
  shown: readonly { values: Values }[],
): string | undefined {
  if (left.length === 0) return undefined;
  const has = new Set(
    shown.flatMap(({ values }) =>
      Object.entries(values).map(([axis, value]) => `${axis} ${value}`),
    ),
  );
  const gone = new Set(
    left
      .flatMap(({ values }) => Object.entries(values).map(([axis, value]) => `${axis} ${value}`))
      .filter((one) => !has.has(one)),
  );
  const what =
    gone.size > 0
      ? listed([...gone])
      : left.length === 1
        ? "one combination"
        : `${left.length} combinations`;
  return `Without ${what}: Figma has nothing for ${listed([...new Set(left.flatMap(({ why }) => why))])}.`;
}
