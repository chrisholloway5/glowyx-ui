/**
 * A theme as this site wears it: the same rules on <html>, in no layer and with selectors that beat
 * the site's own in any order. Popups and frames get them too. Plain Node reads this file.
 *
 * A part of the page in the other mode follows the theme. A part with a theme of its own keeps that.
 * Wireframe mode wins over all of it, because its own class counts more often.
 */
import type { ThemeValues } from "../content/theme-css.ts";

const UNTHEMED = ':where(:not([class*="theme-"]))';
const LIGHT = ["html:root", `html .light${UNTHEMED}`];
const DARK = ["html.dark", `html .dark${UNTHEMED}`];

/** The end of the block that begins at `open`, a brace. */
function endOf(css: string, open: number): number {
  let depth = 0;
  for (let at = open; at < css.length; at += 1) {
    if (css[at] === "{") depth += 1;
    else if (css[at] === "}" && --depth === 0) return at;
  }
  throw new Error("The theme has a brace that nothing closes");
}

/** What stands in a layer, without the layer. */
function withoutLayers(css: string): string {
  const layer = /@layer [\w-]+\s*\{/.exec(css);
  if (!layer) return css;
  const open = layer.index + layer[0].length - 1;
  const end = endOf(css, open);
  return css.slice(0, layer.index) + css.slice(open + 1, end) + withoutLayers(css.slice(end + 1));
}

const small = (css: string) =>
  css
    .replace(/\s+/g, " ")
    .replace(/ ?([{};,]) ?/g, "$1")
    .replace(/(--[\w-]+): /g, "$1:")
    .trim();

/** A theme's title in a comment at the top, which site/theme/apply.ts reads. */
export const titled = (title: string, css: string) => `/* ${title.replaceAll("*/", "")} */${css}`;
export const titleOf = (css: string) => /^\/\* (.*?) \*\//.exec(css)?.[1];

/**
 * A theme's file for this site, whichever form it has (content/theme-css.ts): `:root` and `.dark`, or
 * its own class. What else it says, such as for print, stays as it is.
 */
export function wornFile(css: string, id: string): string {
  const plain = withoutLayers(css.replace(/\/\*[\s\S]*?\*\//g, ""));
  const own = new RegExp(`\\.${id}(?![\\w-])`, "g");
  return small(
    plain.replace(/([^{};]+)\{/g, (all, selectors: string) => {
      if (selectors.trim().startsWith("@")) return all;
      const worn = selectors
        .split(/,(?![^(]*\))/)
        .map((one) => one.trim())
        // There is no shadow root on this site.
        .filter((one) => !one.startsWith(":host"))
        .flatMap((one) => {
          if (one === ":root") return LIGHT;
          if (one === ".dark") return DARK;
          return [one.replace(own, "html:root")];
        });
      return `${worn.join(",")}{`;
    }),
  );
}

/** Values for this site, by the name of the variable without its dashes. */
export function wornValues({ light, dark }: ThemeValues): string {
  const rule = (selectors: readonly string[], values: Readonly<Record<string, string>>) => {
    const lines = Object.entries(values).map(([name, value]) => `--${name}:${value}`);
    return lines.length > 0 ? `${selectors.join(",")}{${lines.join(";")}}` : "";
  };
  return rule(LIGHT, light) + rule(DARK, dark);
}

const HEADINGS = "html:root :is(h1,h2,h3,h4,h5,h6)";

/**
 * A font's rules for this site. A pairing's file says by itself what is set in what. A single font's
 * holds its faces alone, and then the whole site is set in it.
 */
export function wornFont(css: string): string {
  if (/--font-/.test(css)) return css;
  const family = /font-family:\s*(["'][^"']+["']|[^;}]+)/.exec(css)?.[1];
  if (!family) throw new Error("The font's file has no font in it");
  return `${css}html:root body,html:root .font-sans,${HEADINGS}{font-family:${family},ui-sans-serif,system-ui,sans-serif}`;
}
