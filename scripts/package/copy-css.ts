/**
 * Finishes the CSS in packages/ui/dist after the Tailwind CLI: copies the hand-written entry points
 * and the themes, keeps the prebuilt stylesheet off everything on the page that isn't ours, and writes
 * the types that let TypeScript 7 accept `import "glowyx-ui/styles.css"`, and the tokens for design tools.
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
import { loadGroups } from "../theme/tokens.ts";
import { scopeStyles } from "./scope-css.ts";

const ui = join(import.meta.dirname, "..", "..", "packages", "ui");
const dist = join(ui, "dist");
const themesFolder = join(ui, "src", "themes");
const themes = existsSync(themesFolder)
  ? readdirSync(themesFolder).filter((name) => name.endsWith(".css"))
  : [];

mkdirSync(join(dist, "themes"), { recursive: true });
for (const name of ["tokens.css", "theme-only.css", "theme.css"]) {
  copyFileSync(join(ui, "src", "styles", name), join(dist, name));
}
for (const name of themes) copyFileSync(join(themesFolder, name), join(dist, "themes", name));

const styles = join(dist, "styles.css");
writeFileSync(styles, scopeStyles(readFileSync(styles, "utf8")));
const imported = ["styles.css", "theme.css", "theme-only.css"];
for (const name of [...imported, ...themes.map((theme) => `themes/${theme}`)]) {
  writeFileSync(join(dist, `${name}.d.ts`), "export {};\n");
}

const groups = loadGroups();
for (const [name, json] of [
  ["tokens.json", designTokens(groups)],
  ["tokens.resolver.json", designResolver(groups)],
] as const) {
  writeFileSync(join(dist, name), `${JSON.stringify(json)}\n`);
}
