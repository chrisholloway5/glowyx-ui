/** A theme's values by the name of the variable, without its dashes. What has no mode is in `light`. */
export interface ThemeValues {
  light: Record<string, string>;
  dark: Record<string, string>;
}

/** Each innermost rule of a sheet: the last of its selectors, and what it declares. */
function rulesOf(css: string) {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, "");
  return Array.from(plain.matchAll(/([^{}]*)\{([^{}]*)\}/g), ([, selectors = "", body = ""]) => ({
    selector: selectors.split(",").at(-1)?.trim() ?? "",
    values: Array.from(
      body.matchAll(/--([\w-]+)\s*:\s*([^;]*);?/g),
      ([, name = "", value = ""]) => [name, value.replace(/\s+/g, " ").trim()] as const,
    ),
  }));
}

/** What stands behind the comma, for a value that a theme's own goes before. */
const ownValue = (value: string) =>
  /^var\(--glowyx-(?:light|dark)-[\w-]+, (.*)\)$/.exec(value)?.[1] ?? value;

/** What makes the modes and themes nest, and is no value of a theme. */
const isWork = (name: string, value: string) =>
  /^glowyx-(?:if|base)-/.test(name) || value.includes("--glowyx-if-");

/**
 * Reads a theme's CSS in each of its three forms: the default theme's styles/tokens.css; a theme's file,
 * where `.theme-<name>` has a source for day and one for night; and two plain blocks for `:root` and
 * `.dark`, as an app with shadcn/ui has them. A theme without values for both modes is a mistake.
 */
export function readThemeCss(css: string, file = "tokens.css"): ThemeValues {
  const light: Record<string, string> = {};
  const dark: Record<string, string> = {};
  const rules = rulesOf(css);
  const classed = rules.filter(({ selector }) => /^\.theme-[\w-]+$/.test(selector));
  if (classed.length > 0) {
    for (const [name, value] of classed.flatMap(({ values }) => values)) {
      const [, mode, token] = /^glowyx-(light|dark)-([\w-]+)$/.exec(name) ?? [];
      if (token) (mode === "dark" ? dark : light)[token] = value;
      else if (!isWork(name, value)) light[name] = value;
    }
  } else {
    for (const { selector, values } of rules) {
      const mode = selector === ":root" ? light : selector === ".dark" ? dark : undefined;
      for (const [name, value] of values) {
        if (mode && !isWork(name, value)) mode[name] = ownValue(value);
      }
    }
  }
  for (const [selector, values] of [
    [":root", light],
    [".dark", dark],
  ] as const) {
    if (Object.keys(values).length === 0) {
      throw new Error(`${file} has no \`${selector} {\` block with tokens`);
    }
  }
  return { light, dark };
}

/** The two plain blocks, for somebody who puts a theme's values into a stylesheet of their own. */
export function plainThemeCss({ light, dark }: ThemeValues): string {
  const block = (selector: string, values: Record<string, string>) =>
    `${selector} {\n${Object.entries(values)
      .map(([name, value]) => `  --${name}: ${value};\n`)
      .join("")}}\n`;
  return `${block(":root", light)}\n${block(".dark", dark)}`;
}
