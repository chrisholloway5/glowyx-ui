/**
 * The themes, for tests that work out a contrast. The default one is read from src/tokens, where its values
 * are plain: in styles/tokens.css each stands behind a comma, after the source that a theme may set.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

interface Token {
  light?: string;
  dark?: string;
  value?: string;
  wireframe?: string | [light: string, dark: string];
}

// jsdom replaces the global URL, which node:fs rejects, so read by directory path.
const src = join(import.meta.dirname, "..", "src");
const folder = join(src, "tokens");
const tokens = readdirSync(folder)
  .filter((file) => file.endsWith(".json"))
  .flatMap((file) =>
    Object.entries<Token>(JSON.parse(readFileSync(join(folder, file), "utf8")).tokens),
  );

/** Values by name, without the dashes. */
export type Tokens = Readonly<Record<string, string>>;

const values = (of: (token: Token) => string | undefined): Tokens =>
  Object.fromEntries(
    tokens.flatMap(([name, token]) => {
      const value = of(token);
      return value === undefined ? [] : [[name, value]];
    }),
  );

/** What is the same in both modes is in `light` only. */
export const defaultTheme = {
  light: values(({ light, value }) => light ?? value),
  dark: values(({ dark }) => dark),
};

/** The greys of the wireframe mode. */
export const wireframeTheme = {
  light: values(({ wireframe }) => (Array.isArray(wireframe) ? wireframe[0] : wireframe)),
  dark: values(({ wireframe, dark }) =>
    Array.isArray(wireframe) ? wireframe[1] : dark === undefined ? undefined : wireframe,
  ),
};

const block = (selectors: string, of: Tokens) =>
  `  ${selectors} {\n${Object.entries(of)
    .map(([name, value]) => `    --${name}: ${value};\n`)
    .join("")}  }\n`;

/** The same as a stylesheet with two blocks, `:root` and `.dark`. */
export const defaultThemeCss = `@layer theme {
${block(":host,\n  :root", defaultTheme.light)}
${block(":host(.dark),\n  .dark", defaultTheme.dark)}}
`;

/** The themes beside the default one, as their files have them: a source for day and one for night. */
const themesFolder = join(src, "themes");
export const ownThemes = (existsSync(themesFolder) ? readdirSync(themesFolder) : [])
  .filter((file) => /^theme-[\w-]+\.css$/.test(file))
  .map((file) => {
    const sheet = readFileSync(join(themesFolder, file), "utf8");
    const mode = (name: "light" | "dark"): Tokens =>
      Object.fromEntries(
        Array.from(
          sheet.matchAll(new RegExp(`--glowyx-${name}-([\\w-]+):\\s*([^;]+);`, "g")),
          ([, token = "", value = ""]) => [token, value.replace(/\s+/g, " ")],
        ),
      );
    return { name: file.replace(/\.css$/, ""), sheet, light: mode("light"), dark: mode("dark") };
  });

/** What an element gets in each theme and mode: what a theme leaves out is the default's. */
export const themes: readonly { name: string; light: Tokens; dark: Tokens }[] = [
  { name: "the default theme", ...defaultTheme },
  ...ownThemes,
].map(({ name, light, dark }) => ({
  name,
  light: { ...defaultTheme.light, ...light },
  dark: { ...defaultTheme.light, ...light, ...defaultTheme.dark, ...dark },
}));
