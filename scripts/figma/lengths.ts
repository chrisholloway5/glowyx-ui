/** Lists and lengths as a computed style writes them. */

/** Splits at the commas that stand in no brackets. */
export function listed(text: string): string[] {
  const found = [""];
  let depth = 0;
  for (const letter of text) {
    if (letter === "(") depth++;
    if (letter === ")") depth--;
    if (letter === "," && depth === 0) found.push("");
    else found[found.length - 1] += letter;
  }
  return found.map((part) => part.trim()).filter(Boolean);
}

/** "50%", "12px", "calc(50% + 3px)" or "min(50%, 12px)" in pixels, where all of it is `whole`. */
export function lengthOf(text: string, whole: number): number | undefined {
  const [, least, inside = ""] = /^(min|max)\((.*)\)$/s.exec(text.trim()) ?? [];
  if (least) {
    const all = listed(inside).map((one) => lengthOf(one, whole));
    const known = all.filter((one) => one !== undefined);
    if (known.length < all.length) return undefined;
    return least === "min" ? Math.min(...known) : Math.max(...known);
  }
  const sum = /^(?:calc\()?((?:\s*[+-]?\s*[\d.]+(?:e-?\d+)?(?:px|%)?)+)\)?$/.exec(text)?.[1];
  let pixels = 0;
  for (const part of sum?.match(/[+-]?\s*[\d.]+(?:e-?\d+)?(?:px|%)?/g) ?? []) {
    const number = Number.parseFloat(part.replace(/\s/g, ""));
    if (part.endsWith("%")) pixels += (number * whole) / 100;
    else if (part.endsWith("px") || number === 0) pixels += number;
    else return undefined;
  }
  return sum === undefined ? undefined : pixels;
}

/** Splits at spaces outside brackets. */
export function wordsOf(text: string): string[] {
  const found = [""];
  let depth = 0;
  for (const letter of text) {
    if (letter === "(") depth++;
    if (letter === ")") depth--;
    if (depth === 0 && /\s/.test(letter)) found.push("");
    else found[found.length - 1] += letter;
  }
  return found.filter(Boolean);
}
