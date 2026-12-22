/** Copies the hand-written CSS entry points into packages/ui/dist. */
import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const ui = join(import.meta.dirname, "..", "..", "packages", "ui");
mkdirSync(join(ui, "dist"), { recursive: true });
for (const name of ["tokens.css", "theme.css"]) {
  copyFileSync(join(ui, "src", "styles", name), join(ui, "dist", name));
}
