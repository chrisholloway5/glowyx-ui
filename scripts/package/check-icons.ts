/**
 * Checks what thousands of icons cost in the built package: how many files an install has to write and
 * how large they are, and how much more TypeScript reads for a page that uses one. Seconds would differ
 * from one computer to the next, so it counts symbols, which TypeScript's time and memory go by. What an
 * icon weighs in an app is check-size.ts's work. Exits non-zero with one line per problem.
 * Run it after a build: `node scripts/package/check-icons.ts`.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type IconCosts, overLimit, symbolsIn } from "./icon-costs.ts";

const root = join(import.meta.dirname, "..", "..");
const built = join(root, "packages", "ui", "dist", "icons");
const pages = {
  none: "export const page = <p />;",
  index: 'import { CalendarIcon } from "glowyx-ui/icons";\nexport const page = <CalendarIcon />;',
  path: 'import { CalendarIcon } from "glowyx-ui/icons/calendar";\nexport const page = <CalendarIcon />;',
};

/** What TypeScript has read once it has checked this page as an app would. */
function symbolsOf(folder: string, name: keyof typeof pages): number {
  const file = join(folder, `${name}.tsx`);
  writeFileSync(file, `${pages[name]}\n`);
  const tsc = join(root, "node_modules", "typescript", "lib", "tsc.js");
  const options = "--noEmit --strict --module esnext --moduleResolution bundler --jsx react-jsx";
  const types = ["--types", "react", "--extendedDiagnostics"];
  // From the page's own folder: beside a tsconfig.json, TypeScript takes no file by its name.
  const run = spawnSync(process.execPath, [tsc, ...options.split(" "), ...types, file], {
    cwd: folder,
    encoding: "utf8",
  });
  if (run.status !== 0) throw new Error(`TypeScript doesn't take ${pages[name]}\n${run.stdout}`);
  return symbolsIn(run.stdout);
}

function costs(): IconCosts {
  const files = readdirSync(built);
  // Inside the repository, so that the page finds the package and React.
  const cache = join(root, "node_modules", ".cache");
  mkdirSync(cache, { recursive: true });
  const folder = mkdtempSync(join(cache, "glowyx-types-"));
  try {
    const without = symbolsOf(folder, "none");
    return {
      files: files.length,
      bytes: files.reduce((sum, file) => sum + statSync(join(built, file)).size, 0),
      symbols: symbolsOf(folder, "index") - without,
      symbolsByPath: symbolsOf(folder, "path") - without,
    };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

const found = costs();
const problems = overLimit(found);
for (const problem of problems) console.error(problem);
if (problems.length > 0) process.exit(1);
console.log(
  `icons cost ok (${found.files} files, ${(found.bytes / 1e6).toFixed(1)} MB, ${found.symbols} symbols, ${found.symbolsByPath} by a path)`,
);
