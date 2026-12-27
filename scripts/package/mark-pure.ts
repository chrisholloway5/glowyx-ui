/**
 * Marks the calls that make a component in packages/ui/dist, after tsc and before the sizes are checked:
 *   node ../../scripts/package/mark-pure.ts
 *
 * A bundler can't know that `const Menu = forwardRef(…)` does nothing but make Menu, so it keeps the call
 * and all that Menu needs, though nobody uses it. It leaves out what bears this mark. Without it, an app with
 * PaymentMethodPicker alone got the menu of PaymentMethodActions too, which is in the same file: 62 kB.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/** React's calls that only make something, and the joining of class names. */
const makers = ["forwardRef", "memo", "lazy", "createContext", "cn"];
const call = new RegExp(
  String.raw`^((?:export )?const [\w$]+ = )(?=(?:${makers.join("|")})\()`,
  "gm",
);

/** The compiled file with its marks, on the same lines as before. */
export const markPure = (code: string): string => code.replace(call, "$1/* @__PURE__ */ ");

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const dist = join(import.meta.dirname, "..", "..", "packages", "ui", "dist");
  for (const folder of ["components", "hooks", "lib"]) {
    for (const name of readdirSync(join(dist, folder), { recursive: true, encoding: "utf8" })) {
      if (!name.endsWith(".js")) continue;
      const file = join(dist, folder, name);
      const code = readFileSync(file, "utf8");
      const marked = markPure(code);
      if (marked !== code) writeFileSync(file, marked);
    }
  }
}
