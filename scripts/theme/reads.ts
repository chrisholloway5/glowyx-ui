/**
 * Where the sources read a variable of the library, and what they put behind the comma. A class names
 * a variable in two ways: `h-[calc(var(--a,1px)*2)]`, and short, `h-(--a,1px)` or `text-(length:--a,1px)`.
 */
import { resolveTailwind } from "./tailwind-values.ts";

export interface Read {
  /** Without its dashes: "glowyx-button-radius". */
  name: string;
  /** What stands behind the comma, in plain CSS. Nothing there: undefined. */
  fallback?: string;
}

const start = /(?:var\(|(?<=[\w\]])-\((?:[a-z]+:)?)--(glowyx-[a-z\d]+(?:-[a-z\d]+)*)(?=[,)])/g;

/** From behind the name to the bracket that closes the read. */
function restOf(source: string, from: number): string {
  let depth = 1;
  for (let at = from; at < source.length; at++) {
    if (source[at] === "(") depth++;
    if (source[at] === ")" && --depth === 0) return source.slice(from, at);
  }
  return "";
}

/** Without spaces, and with Tailwind's functions worked out, so that two ways to write a value are equal. */
export const plainCss = (value: string) =>
  resolveTailwind(value.replaceAll("_", " ")).replace(/\s+/g, "");

export function readsIn(source: string): Read[] {
  return Array.from(source.matchAll(start), (found) => {
    const rest = restOf(source, found.index + found[0].length);
    return {
      name: found[1] ?? "",
      ...(rest.startsWith(",") && { fallback: plainCss(rest.slice(1)) }),
    };
  });
}
