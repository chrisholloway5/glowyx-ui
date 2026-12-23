/**
 * Finishes the CSS in packages/ui/dist after the Tailwind CLI: copies the hand-written entry points,
 * keeps the prebuilt stylesheet off everything on the page that isn't ours, and writes the types that
 * let TypeScript 7 accept `import "glowyx-ui/styles.css"`.
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { scopeStyles } from "./scope-css.ts";

const ui = join(import.meta.dirname, "..", "..", "packages", "ui");
const dist = join(ui, "dist");
mkdirSync(dist, { recursive: true });
for (const name of ["tokens.css", "theme.css"]) {
  copyFileSync(join(ui, "src", "styles", name), join(dist, name));
}
const styles = join(dist, "styles.css");
writeFileSync(styles, scopeStyles(readFileSync(styles, "utf8")));
for (const name of ["styles.css", "theme.css"]) {
  writeFileSync(join(dist, `${name}.d.ts`), "export {};\n");
}
