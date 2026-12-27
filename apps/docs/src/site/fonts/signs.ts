/**
 * Which signs a font has, as runs of code points: [first, last], in order. As text it is two numbers a
 * run in base 36, the gap since the run before and its length less one, so that 500 fonts fit in one
 * small file.
 */
export type Signs = readonly (readonly [first: number, last: number])[];

export function signsOf(points: Iterable<number>): Signs {
  const runs: [number, number][] = [];
  for (const point of [...new Set(points)].sort((a, b) => a - b)) {
    const run = runs.at(-1);
    if (run && run[1] === point - 1) run[1] = point;
    else runs.push([point, point]);
  }
  return runs;
}

export function writeSigns(signs: Signs): string {
  let end = 0;
  return signs
    .map(([first, last]) => {
      const gap = (first - end).toString(36);
      end = last;
      return first === last ? gap : `${gap}-${(last - first).toString(36)}`;
    })
    .join(" ");
}

export function readSigns(text: string): Signs {
  let end = 0;
  return text
    .split(" ")
    .filter(Boolean)
    .map((run) => {
      const [gap = "", more = "0"] = run.split("-");
      const first = end + Number.parseInt(gap, 36);
      end = first + Number.parseInt(more, 36);
      return [first, end] as const;
    });
}

export function hasSign(signs: Signs, point: number): boolean {
  let from = 0;
  let to = signs.length - 1;
  while (from <= to) {
    const middle = (from + to) >> 1;
    const [first, last] = signs[middle] as readonly [number, number];
    if (point < first) to = middle - 1;
    else if (point > last) from = middle + 1;
    else return true;
  }
  return false;
}

/** Spaces, joiners and signs that only change the one before: no font has to draw them. */
const UNSEEN = /[\s\p{Cc}\p{Cf}\p{Variation_Selector}]/u;

/** What a font can't write of a text: each sign once, in the text's order. */
export function missingSigns(signs: Signs, text: string): string[] {
  // An accent may be typed by itself: "é" in two parts is one sign of the font.
  return [...new Set(text.normalize("NFC"))].filter(
    (sign) => !UNSEEN.test(sign) && !hasSign(signs, sign.codePointAt(0) as number),
  );
}
