/** Works out what a browser would: every colour of a theme in one mode, those that are mixed as well. */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type Color, formatCss, interpolateWithPremultipliedAlpha, oklch, parse } from "culori";
import { readThemeCss, type ThemeValues } from "../../apps/docs/src/content/theme-css.ts";
import { repo } from "../items/load.ts";
import {
  defaultValues,
  loadGroups,
  type Mode,
  type TokenGroup,
  wireframeValues,
} from "./tokens.ts";

type Values = Readonly<Record<string, string>>;

/** Splits at the commas, or at another sign, that stand in no brackets. */
function parts(text: string, at = ","): string[] {
  const found = [""];
  let depth = 0;
  for (const letter of text) {
    if (letter === "(") depth += 1;
    if (letter === ")") depth -= 1;
    if (letter === at && depth === 0) found.push("");
    else found[found.length - 1] += letter;
  }
  return found.map((part) => part.trim());
}

/** What stands in the brackets of the function that `text` is, and nothing after it. */
const inside = (text: string, name: string) =>
  text.startsWith(`${name}(`) && text.endsWith(")") ? text.slice(name.length + 1, -1) : undefined;

/** A variable's value, or what stands behind its comma. */
function readFrom(variable: string, values: Values): [name: string, value: string] {
  const [name = "", ...fallback] = parts(variable);
  const value = values[name.slice(2)] ?? (fallback.length > 0 ? fallback.join(", ") : undefined);
  if (value === undefined) throw new Error(`${name} has no value and no default`);
  return [name, value];
}

/** What `calc(6% * var(--strength, 1))` comes to, 6. As in CSS, signs stand between spaces. */
function amount(expression: string, values: Values): number {
  const text = expression.trim();
  const variable = inside(text, "var");
  if (variable !== undefined) return amount(readFrom(variable, values)[1], values);
  const [left = "", sign, ...more] = parts(text, " ").filter((word) => word !== "");
  if (sign === undefined) {
    const sum = inside(text, "calc") ?? inside(text, "");
    const number = sum === undefined ? Number(text.replace(/%$/, "")) : amount(sum, values);
    if (text === "" || Number.isNaN(number)) throw new Error(`"${text}" is no number`);
    return number;
  }
  // From the left, products first.
  const sums = [amount(left, values)];
  const words = [sign, ...more];
  for (let at = 0; at < words.length; at += 2) {
    const next = amount(words[at + 1] ?? "", values);
    const last = sums.length - 1;
    if (words[at] === "*") sums[last] = (sums[last] ?? 0) * next;
    else if (words[at] === "/") sums[last] = (sums[last] ?? 0) / next;
    else if (words[at] === "+") sums.push(next);
    else if (words[at] === "-") sums.push(-next);
    else throw new Error(`"${words[at]}" is no sign that the checks know`);
  }
  return sums.reduce((sum, each) => sum + each, 0);
}

/** "var(--primary) 12%" as the colour and its share. */
function share(part: string | undefined, values: Values): [string, number | undefined] {
  const words = parts(part ?? "", " ");
  const last = words.at(-1) ?? "";
  if (words.length < 2 || !/^calc\(|^[\d.]+%$/.test(last)) return [part ?? "", undefined];
  const percent = Math.min(100, Math.max(0, amount(last, values)));
  return [words.slice(0, -1).join(" "), percent / 100];
}

function mix(text: string, values: Values, path: readonly string[]): Color {
  const [way = "", first, second] = parts(text);
  const space = /^in (oklab|oklch|srgb)$/.exec(way)?.[1];
  if (!space) throw new Error(`"${way}" is no way to mix that the checks know`);
  const [a, givenA] = share(first, values);
  const [b, givenB] = share(second, values);
  const partA = givenA ?? (givenB === undefined ? 0.5 : 1 - givenB);
  const partB = givenB ?? 1 - partA;
  const whole = partA + partB;
  const both = [colour(a, values, path), colour(b, values, path)];
  const mode = space === "srgb" ? "rgb" : (space as "oklab" | "oklch");
  const mixed = interpolateWithPremultipliedAlpha(both, mode)(partB / whole);
  return { ...mixed, alpha: (mixed.alpha ?? 1) * Math.min(whole, 1) };
}

function colour(expression: string, values: Values, path: readonly string[]): Color {
  const text = expression.trim();
  const variable = inside(text, "var");
  if (variable !== undefined) {
    const [name, value] = readFrom(variable, values);
    if (path.includes(name)) throw new Error(`${name} reads itself: ${path.join(", ")}`);
    return colour(value, values, [...path, name]);
  }
  const mixed = inside(text, "color-mix");
  if (mixed !== undefined) return mix(mixed, values, path);
  const plain = parse(text);
  if (!plain) throw new Error(`"${text}" is no colour that the checks can work out`);
  return plain;
}

/** The colour of an expression such as `color-mix(in oklab, var(--primary) 12%, transparent)`, as `oklch()`. */
export function resolveColor(expression: string, values: Values): string {
  return formatCss(oklch(colour(expression, values, []))) ?? "";
}

export interface Look {
  /** "the default theme, dark" */
  name: string;
  mode: Mode;
  /** Every variable, by its name without dashes. One that derives has its expression, unless the theme sets it. */
  values: Values;
}

/**
 * Every theme, by day and by night, and the wireframe mode. `sheets` holds the CSS of each theme's file by
 * its name; what a theme leaves out is the default's.
 */
export function looksOf(
  groups: readonly TokenGroup[],
  sheets: Readonly<Record<string, string>> = {},
): Look[] {
  const defaults = defaultValues(groups);
  const derived = Object.fromEntries(
    groups
      .flatMap(({ tokens }) => tokens)
      .flatMap(({ name, derives }) => (derives === undefined ? [] : [[name, derives]])),
  );
  const themes: [string, ThemeValues][] = [
    ["the default theme", { light: {}, dark: {} }],
    ...Object.entries(sheets).map(([name, css]): [string, ThemeValues] => [
      name,
      readThemeCss(css, name),
    ]),
    ["the wireframe mode", wireframeValues(groups)],
  ];
  return themes.flatMap(([name, { light, dark }]) => {
    const day = { ...derived, ...defaults.light, ...light };
    return [
      { name: `${name}, light`, mode: "light" as const, values: day },
      {
        name: `${name}, dark`,
        mode: "dark" as const,
        values: { ...day, ...defaults.dark, ...dark },
      },
    ];
  });
}

/** The same for the themes that are there: each `theme-<name>.css` in packages/ui/src/themes. */
export function everyLook(groups: readonly TokenGroup[] = loadGroups()): Look[] {
  const folder = join(repo, "packages/ui/src/themes");
  const files = (existsSync(folder) ? readdirSync(folder) : []).filter((file) =>
    /^theme-[\w-]+\.css$/.test(file),
  );
  return looksOf(
    groups,
    Object.fromEntries(files.map((file) => [file, readFileSync(join(folder, file), "utf8")])),
  );
}
