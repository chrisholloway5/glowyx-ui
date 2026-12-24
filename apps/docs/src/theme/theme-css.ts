import { SITE_URL } from "../content/site.ts";
import type { ThemeValues } from "../content/theme-css.ts";
import { readOklch } from "./color.ts";
import { valuesOf } from "./make-theme.ts";
import { type ThemeSettings, toQuery } from "./settings.ts";
import type { MakerFont } from "./starts.ts";

/** How the project got Glowyx UI: the source copied into it, or the package installed. */
export type Route = "copy" | "package";

const MAKER_URL = `${SITE_URL}/theme/`;

/** The colours that a plain shadcn theme has Tailwind names for. */
const SHADCN =
  /^(?:background|foreground|(?:card|popover|primary|secondary|muted|accent)(?:-foreground)?|destructive|border|input|ring|chart-[1-5])$/;

/** shadcn's Sidebar has colours of its own. Here each is one of ours. */
const sidebar = {
  sidebar: "card",
  "sidebar-foreground": "card-foreground",
  "sidebar-primary": "primary",
  "sidebar-primary-foreground": "primary-foreground",
  "sidebar-accent": "accent",
  "sidebar-accent-foreground": "accent-foreground",
  "sidebar-border": "border",
  "sidebar-ring": "ring",
};

const line = (name: string, value: string) => `  --${name}: ${value};`;
const lines = (values: Readonly<Record<string, string>>) =>
  Object.entries(values).map(([name, value]) => line(name, value));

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
  const copied = route === "copy";
  const aliases = copied
    ? Object.entries(sidebar)
        .filter(([name]) => !(name in light))
        .map(([name, ours]) => line(name, `var(--${ours})`))
    : [];
  const beyondShadcn = Object.entries(light)
    .filter(([name, value]) => readOklch(value) && !SHADCN.test(name) && !/^sidebar/.test(name))
    .map(([name]) => line(`color-${name}`, `var(--${name})`));
  return [
    "/* Glowyx UI theme. Change it at",
    `   ${MAKER_URL}${toQuery(settings)} */`,
    ".light,",
    ":root {",
    ...lines(light),
    // Tailwind's classes read the variables, and the package's own do too.
    ...(font?.mono ? [line("font-mono", font.mono)] : []),
    ...aliases,
    "}",
    "",
    ".dark {",
    ...lines(dark),
    ...aliases,
    ...(copied ? ["  color-scheme: dark;"] : []),
    "}",
    ...(font ? fontRules(font) : []),
    ...(copied
      ? [
          "",
          // In a layer, so that one the project sets itself wins.
          "@layer theme {",
          "  :root {",
          "    color-scheme: light;",
          "  }",
          "}",
          "",
          "@theme inline {",
          ...beyondShadcn,
          line("radius-sm", "calc(var(--radius) * 0.75)"),
          line("radius-md", "calc(var(--radius) * 0.875)"),
          line("radius-lg", "var(--radius)"),
          line("radius-xl", "calc(var(--radius) * 1.25)"),
          "}",
        ]
      : []),
    "",
  ].join("\n");
}
