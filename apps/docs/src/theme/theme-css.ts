import { themeToShadcn } from "glowyx-ui";
import { SITE_URL } from "../content/site.ts";
import type { ThemeValues } from "../content/theme-css.ts";
import { valuesOf } from "./make-theme.ts";
import { type ThemeSettings, toQuery } from "./settings.ts";
import type { MakerFont } from "./starts.ts";

/** How the project got Glowyx UI: the source copied into it, or the package installed. */
export type Route = "copy" | "package";

const MAKER_URL = `${SITE_URL}/theme/`;

const lines = (values: Readonly<Record<string, string>>) =>
  Object.entries(values)
    .map(([name, value]) => `  --${name}: ${value};\n`)
    .join("");

const fontRules = ({ body, heading, mono }: MakerFont) => [
  "",
  "body {",
  `  font-family: ${body};`,
  "}",
  ...(heading && heading !== body
    ? ["", ":is(h1, h2, h3, h4, h5, h6) {", `  font-family: ${heading};`, "}"]
    : []),
  ...(mono ? ["", ":is(code, kbd, pre, samp) {", `  font-family: ${mono};`, "}"] : []),
];

/** What the visitor copies. */
export function themeCss(
  settings: ThemeSettings,
  route: Route,
  {
    start,
    font,
  }: {
    /** The values of the theme it starts from. Our own is there already. */
    start?: ThemeValues | undefined;
    font?: MakerFont | undefined;
  } = {},
): string {
  const { light, dark } = valuesOf(settings, start);
  // Tailwind's classes read the variable, and the package's own do too.
  const day = { ...light, ...(font?.mono && { "font-mono": font.mono }) };
  const fonts = font ? `${fontRules(font).join("\n")}\n` : "";
  const head = `/* Glowyx UI theme. Change it at\n   ${MAKER_URL}${toQuery(settings)} */\n`;
  if (route === "copy") {
    const css = themeToShadcn({ light: day, dark });
    const behind = css.indexOf("\n@layer theme {");
    return `${head}${css.slice(0, behind)}${fonts}${css.slice(behind)}`;
  }
  return `${head}.light,\n:root {\n${lines(day)}}\n\n.dark {\n${lines(dark)}}\n${fonts}`;
}
