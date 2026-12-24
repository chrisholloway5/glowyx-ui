/**
 * What a theme's file says, whichever of our forms it has. Only this file knows them; everyone else
 * gets plain values. Plain Node reads it too.
 *
 * - `:root { --primary: … }` and `.dark { --primary: … }`, as in tokens.css.
 * - `.theme-volcano { --glowyx-light-primary: …; --glowyx-dark-primary: …; --radius: … }`, where
 *   lines that only choose between the two (`--primary: var(--glowyx-if-light, …)`) say nothing new.
 */
export interface ThemeTokens {
  /** Each variable with its value in light mode, in the file's order. */
  light: Readonly<Record<string, string>>;
  /** Those that dark mode changes. */
  dark: Readonly<Record<string, string>>;
}

/** The two switches and what a brand is worked out from. They are the files' own machinery. */
const MACHINERY = /^--glowyx-(?:if|base)-/;
const SOURCE = /^--glowyx-(light|dark)-/;
/** `var(--glowyx-light-primary, oklch(…))`: the value stands behind the comma. */
const FALLBACK = /^var\(\s*--glowyx-(?:light|dark)-[\w-]+\s*,\s*([\s\S]+)\)$/;

const rootOnly = /^(?::root|:host)$/;
const darkOnly = /^(?:\.dark|:host\(\.dark\))$/;
const oneTheme = /^\.theme-[\w-]+$/;

/** The rules of a sheet that has no braces but those of rules and of what stands round them. */
function rulesOf(css: string): (readonly [selectors: string[], body: string])[] {
  return [...css.matchAll(/([^{};]+)\{([^{}]*)\}/g)].map(([, selectors = "", body = ""]) => [
    // `.a :where(.dark, .light)` has a comma of its own.
    selectors.split(/,(?![^(]*\))/).map((one) => one.trim()),
    body,
  ]);
}

const declarationsOf = (body: string) =>
  [...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+)(?:;|$)/g)].map(
    ([, name = "", value = ""]) => [name, value.replace(/\s+/g, " ").trim()] as const,
  );

export function tokensOf(css: string): ThemeTokens {
  const light: Record<string, string> = {};
  const dark: Record<string, string> = {};
  const seen = { root: false, dark: false, class: false };
  for (const [selectors, body] of rulesOf(css.replace(/\/\*[\s\S]*?\*\//g, ""))) {
    const has = (pattern: RegExp) => selectors.some((one) => pattern.test(one));
    if (has(oneTheme)) {
      seen.class = true;
      for (const [name, value] of declarationsOf(body)) {
        const mode = SOURCE.exec(name)?.[1];
        if (mode) (mode === "light" ? light : dark)[name.replace(SOURCE, "--")] = value;
        else if (!MACHINERY.test(name) && !/var\(\s*--glowyx-(?:light|dark)-/.test(value)) {
          light[name] = value;
          // It may be worked out from colours, so dark mode works it out again.
          if (value.includes("var(")) dark[name] = value;
        }
      }
      continue;
    }
    const mode = has(rootOnly) ? light : has(darkOnly) ? dark : undefined;
    if (!mode) continue;
    for (const [name, value] of declarationsOf(body)) {
      if (MACHINERY.test(name) || SOURCE.test(name)) continue;
      mode[name] = FALLBACK.exec(value)?.[1]?.trim() ?? value;
      seen[mode === light ? "root" : "dark"] = true;
    }
  }
  if (!seen.class && !seen.root) throw new Error("The theme has no block for :root");
  if (!seen.class && !seen.dark) throw new Error("The theme has no block for .dark");
  return { light, dark };
}

/** A mode's variables, each with the value it has there. */
export const inMode = ({ light, dark }: ThemeTokens, mode: "light" | "dark") =>
  mode === "dark" ? { ...light, ...dark } : light;
