/**
 * Writes the icons into packages/ui/dist/icons: a component for each style of a drawing, in modules
 * that drawings share (files.ts says which), their types, and an index of them all. A drawing that
 * hasn't changed comes from what an earlier build kept in node_modules/.cache, because working out five
 * styles takes time. Run: `node scripts/icons/build.ts`. `--out <folder>` writes somewhere else, and
 * then ids may follow, for a few drawings. `--svg <folder>` also writes a plain SVG file for each icon,
 * `<style>/<id>.svg`, and icons.json with their titles, categories and tags.
 */
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { drawingIds, iconsFolder } from "./drawing.ts";
import { beginningOf, beginnings, fileName } from "./files.ts";
import { hashOfScript } from "./kept.ts";
import { type Made, makeAll } from "./make.ts";
import { type Art, type Style, styles, svg } from "./styles.ts";

/** The component's name: `file-plus` in the solid style is `FilePlusSolidIcon`. */
export function componentName(id: string, style: Style): string {
  const pascal = (words: string) =>
    words.replace(/(?:^|-)([a-z0-9])/g, (_, letter: string) => letter.toUpperCase());
  return `${pascal(id)}${style === "outline" ? "" : pascal(style)}Icon`;
}

type Drawn = Pick<Made, "id" | "arts" | "mirror">;

/** The source of a module with the icons of these drawings. */
export function moduleSource(drawings: readonly Drawn[]): string {
  const lines: string[] = [];
  let names = 0;
  for (const { id, arts, mirror } of drawings) {
    // Path data that several styles share is there once.
    const uses = new Map<string, number>();
    for (const { tone, stroke, fill } of arts.values()) {
      for (const d of [tone?.d, stroke?.d, fill]) if (d) uses.set(d, (uses.get(d) ?? 0) + 1);
    }
    const shared = new Map<string, string>();
    for (const [d, count] of uses) {
      if (count === 1) continue;
      shared.set(d, `d${names++}`);
      lines.push(`const ${shared.get(d)} = ${JSON.stringify(d)};`);
    }
    const data = (d: string) => shared.get(d) ?? JSON.stringify(d);
    for (const [style, { tone, stroke, fill }] of arts) {
      const name = componentName(id, style);
      const paths = [
        tone &&
          `tone: { d: ${data(tone.d)}, opacity: ${tone.opacity}${tone.width ? `, width: ${tone.width}` : ""} }`,
        stroke && `stroke: { d: ${data(stroke.d)}, width: ${stroke.width} }`,
        fill && `fill: ${data(fill)}`,
        mirror && "mirror: true",
      ].filter(Boolean);
      lines.push(
        `export const ${name} = /* @__PURE__ */ createIcon("${name}", { ${paths.join(", ")} });`,
      );
    }
  }
  const head = lines.length > 0 ? 'import { createIcon } from "../lib/create-icon.js";' : NOTHING;
  return `${[head, ...lines].join("\n")}\n`;
}

/** What makes a file without icons a module: package.json has its path already. */
const NOTHING = "export {};";

const list = (id: string) => styles.map((style) => componentName(id, style)).join(", ");

/** The types of such a module. An editor shows the title when the name is typed. */
export function moduleTypes(drawings: readonly Pick<Made, "id" | "title">[]): string {
  const lines = drawings.flatMap(({ id, title }) =>
    styles.map(
      (style) =>
        `/** ${title}, ${style}. */\nexport declare const ${componentName(id, style)}: Icon;`,
    ),
  );
  const head = lines.length > 0 ? 'import type { Icon } from "../lib/create-icon.js";' : NOTHING;
  return `${[head, ...lines].join("\n")}\n`;
}

/** The drawings of each file, by how their ids begin. A file without any is there too. */
function shared<T>(drawings: readonly T[], idOf: (drawing: T) => string): Map<string, T[]> {
  const files = new Map<string, T[]>([...beginnings].sort().map((beginning) => [beginning, []]));
  for (const drawing of drawings) files.get(beginningOf(idOf(drawing)))?.push(drawing);
  return files;
}

/** The index: it names every icon, so that a build needn't open the files that it takes nothing from. */
export const indexSource = (ids: readonly string[]) =>
  `${[...shared(ids, (id) => id)]
    .filter(([, own]) => own.length > 0)
    .map(
      ([beginning, own]) =>
        `export { ${own.map(list).join(", ")} } from "./${fileName(beginning)}.js";`,
    )
    .join("\n")}\n`;

/** The types of the index. An editor reads the names from the files, so they are not here again. */
export const indexTypes = (ids: readonly string[]) =>
  `export type { Icon, IconProps } from "../lib/create-icon.js";\n${[...shared(ids, (id) => id)]
    .filter(([, own]) => own.length > 0)
    .map(([beginning]) => `export * from "./${fileName(beginning)}.js";`)
    .join("\n")}\n`;

/** Says what the last build of the whole set wrote in this checkout, and where. */
const doneFile = join(iconsFolder, "../../../node_modules/.cache/glowyx/icons-done.txt");

/**
 * Changes when a drawing comes, goes or is saved again, or a part or a script changes. It doesn't open
 * the drawings' files, because opening thousands takes seconds on a busy machine.
 */
function printOf(ids: readonly string[], from: string): string {
  const hash = createHash("sha256").update(hashOfScript(join(import.meta.dirname, "build.ts")));
  const parts = join(from, "parts");
  for (const name of existsSync(parts) ? readdirSync(parts).sort() : []) {
    hash.update(`${name}\0`).update(readFileSync(join(parts, name)));
  }
  for (const id of ids) {
    const { size, mtimeMs } = statSync(join(from, `${id}.json`));
    hash.update(`${id} ${size} ${mtimeMs}\n`);
  }
  return hash.digest("hex");
}

/** The folder that has the whole set, and what it was made from. */
const readDone = () => (existsSync(doneFile) ? readFileSync(doneFile, "utf8").split("\n") : []);

/** Whether `out` still has what the last build of the whole set wrote from the same files. */
function isDone(print: string, out: string): boolean {
  const [folder, made] = readDone();
  return (
    folder === out &&
    made === print &&
    existsSync(out) &&
    // The modules and their types, and those of the index.
    readdirSync(out).length === 2 * beginnings.length + 2
  );
}

export interface BuildOptions {
  ids?: readonly string[];
  from?: string;
  out: string;
  svg?: string | undefined;
  /** The folder that keeps what a build made. Default: node_modules/.cache/glowyx. */
  kept?: string;
}

/** Two drawings whose icons would have the same name. */
function clashes(ids: readonly string[]): string[] {
  const owners = new Map<string, string>();
  return ids.flatMap((id) =>
    styles.flatMap((style) => {
      const name = componentName(id, style);
      const owner = owners.get(name);
      owners.set(name, id);
      return owner ? [`${id}: ${name} is also the name of an icon of ${owner}`] : [];
    }),
  );
}

/** Builds some or all drawings. Returns what is wrong, and then has written nothing. */
export async function build(options: BuildOptions): Promise<string[]> {
  const { ids, from = iconsFolder, out, svg: plain, kept } = options;
  const all = ids ?? drawingIds(from);
  const same = clashes(all);
  if (same.length > 0) return same;
  const print = ids || plain ? undefined : printOf(all, from);
  if (print && isDone(print, out)) return [];

  const made = await makeAll(all, from, kept);
  const problems = made.flatMap((one) => one.problems.map((problem) => `${one.id}: ${problem}`));
  if (problems.length > 0) return problems;

  if (readDone()[0] === out) rmSync(doneFile);
  // Whatever an earlier build left there is gone, but only when the whole set is written.
  if (!ids) rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const [beginning, own] of shared(made, ({ id }) => id)) {
    if (ids && own.length === 0) continue;
    const file = join(out, fileName(beginning));
    writeFileSync(`${file}.js`, moduleSource(own));
    writeFileSync(`${file}.d.ts`, moduleTypes(own));
  }
  writeFileSync(join(out, "index.js"), indexSource(all));
  writeFileSync(join(out, "index.d.ts"), indexTypes(all));
  if (print) {
    mkdirSync(dirname(doneFile), { recursive: true });
    writeFileSync(doneFile, `${out}\n${print}`);
  }
  if (plain) writePlain(made, plain);
  return [];
}

/** A plain SVG file for each icon, and what they are called. */
function writePlain(made: readonly Made[], folder: string): void {
  for (const style of styles) {
    mkdirSync(join(folder, style), { recursive: true });
    for (const { id, arts } of made) {
      writeFileSync(join(folder, style, `${id}.svg`), svg(arts.get(style) as Art));
    }
  }
  const icons = made.map(({ id, title, category, tags, mirror }) => ({
    id,
    title,
    category,
    tags,
    ...(mirror && { mirror }),
  }));
  writeFileSync(join(folder, "icons.json"), `${JSON.stringify({ styles, icons })}\n`);
}

async function run(args: string[]): Promise<void> {
  const ids: string[] = [];
  let out: string | undefined;
  let plain: string | undefined;
  for (let index = 0; index < args.length; index++) {
    const arg = args[index] as string;
    const value = args[index + 1];
    if (arg === "--out" && value) out = args[++index] as string;
    else if (arg === "--svg" && value) plain = args[++index] as string;
    else if (arg.startsWith("--")) throw new Error(`${arg} isn't an option, or lacks its folder`);
    else ids.push(arg);
  }
  // The package's own folder has the whole set, or the paths of the others would lead to nothing.
  if (ids.length > 0 && !out) throw new Error("say where a few drawings go: --out <folder>");
  out ??= join(iconsFolder, "..", "dist", "icons");
  const problems = await build({ ...(ids.length > 0 && { ids }), out, svg: plain });
  for (const problem of problems) console.error(problem);
  if (problems.length > 0) process.exitCode = 1;
  else {
    const count = ids.length || drawingIds().length;
    console.log(
      `icons ok (${count} drawings × ${styles.length} styles = ${count * styles.length})`,
    );
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await run(process.argv.slice(2));
