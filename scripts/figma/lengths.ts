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

const sums: Readonly<Record<string, (all: readonly number[]) => number>> = {
  "": ([only = Number.NaN]) => only,
  calc: ([only = Number.NaN]) => only,
  min: (all) => Math.min(...all),
  max: (all) => Math.max(...all),
  clamp: ([least = Number.NaN, wanted = Number.NaN, most = Number.NaN]) =>
    Math.max(least, Math.min(wanted, most)),
};

/** "50%", "calc(50% + 3px)" or "clamp(8px, 50%, 100% - 8px)" in pixels, where all of it is `whole`. */
export function lengthOf(text: string, whole: number): number | undefined {
  let rest = text.trim();
  const take = (what: RegExp) => {
    const found = what.exec(rest);
    if (found) rest = rest.slice(found[0].length).trimStart();
    return found;
  };
  /** One length after another, from the front of the text. What it can't read is no number. */
  const one = (): number => {
    const name = take(/^([a-z]*)\(/)?.[1];
    if (name !== undefined) {
      const all = [sum()];
      while (take(/^,/)) all.push(sum());
      const of = take(/^\)/) ? sums[name] : undefined;
      return of ? of(all) : Number.NaN;
    }
    const [, number, unit] = take(/^([+-]?\d*\.?\d+(?:e[+-]?\d+)?)(px|%)?(?![a-z\d])/) ?? [];
    if (number === undefined) return Number.NaN;
    if (unit === "%") return (Number(number) * whole) / 100;
    return unit === "px" || Number(number) === 0 ? Number(number) : Number.NaN;
  };
  const sum = (): number => {
    let all = one();
    for (let sign = take(/^[+-](?=\s|\()/); sign; sign = take(/^[+-](?=\s|\()/))
      all += sign[0] === "-" ? -one() : one();
    return all;
  };
  const found = sum();
  return rest !== "" || Number.isNaN(found) ? undefined : found;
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
