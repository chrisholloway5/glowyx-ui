/**
 * Finishes the CSS in packages/ui/dist after the Tailwind CLI: copies the hand-written entry points, the
 * themes and the colour scales, writes the ready styles for apps without Tailwind, keeps the prebuilt
 * stylesheet off everything on the page that isn't ours, and writes the types that let TypeScript 7 accept
 * `import "glowyx-ui/styles.css"`, and the tokens for design tools.
 */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { designResolver, designTokens } from "../theme/design-tokens.ts";
import { plainCss } from "../theme/effects/sheet.ts";
import { sheets } from "../theme/effects/sheets.ts";
import { loadGroups } from "../theme/tokens.ts";
import { scopeStyles } from "./scope-css.ts";

const ui = join(import.meta.dirname, "..", "..", "packages", "ui");
const dist = join(ui, "dist");
const themesFolder = join(ui, "src", "themes");
const themes = existsSync(themesFolder)
  ? readdirSync(themesFolder).filter((name) => name.endsWith(".css"))
  : [];

const scales = readdirSync(join(ui, "src", "styles", "colors")).map((name) => `colors/${name}`);

for (const folder of ["themes/plain", "colors"]) mkdirSync(join(dist, folder), { recursive: true });
const extras = ["language-styles.css", "system-fonts.css", "type-scale.css"];
for (const name of [
  "tokens.css",
  "theme-only.css",
  "theme.css",
  "colors.css",
  ...extras,
  ...scales,
]) {
  copyFileSync(join(ui, "src", "styles", name), join(dist, name));
}
for (const name of themes) copyFileSync(join(themesFolder, name), join(dist, "themes", name));

const plain = Object.entries(sheets).map(([id, make]) => {
  writeFileSync(join(dist, "themes", "plain", `${id}.css`), plainCss(make()));
  return `plain/${id}.css`;
});

const styles = join(dist, "styles.css");
writeFileSync(styles, scopeStyles(readFileSync(styles, "utf8")));
const imported = ["styles.css", "theme.css", "theme-only.css", "colors.css", ...extras, ...scales];
for (const name of [...imported, ...[...themes, ...plain].map((theme) => `themes/${theme}`)]) {
  writeFileSync(join(dist, `${name}.d.ts`), "export {};\n");
}

const groups = loadGroups();
for (const [name, json] of [
  ["tokens.json", designTokens(groups)],
  ["tokens.resolver.json", designResolver(groups)],
] as const) {
  writeFileSync(join(dist, name), `${JSON.stringify(json)}\n`);
}
