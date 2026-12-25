/**
 * Writes the icons into packages/ui/dist/icons: one module per drawing with a component for each
 * style, their types, and an index of them all. A drawing that hasn't changed comes from what an
 * earlier build kept in node_modules/.cache, because working out five styles takes time. Run:
 * `node scripts/icons/build.ts [ids]`, without ids for the whole set. `--out <folder>` writes somewhere else; `--svg <folder>` also writes a plain SVG
 * file for each icon, `<style>/<id>.svg`, and icons.json with their titles, categories and tags.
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
import { hashOfScript } from "./kept.ts";
import { type Made, makeAll } from "./make.ts";
import { type Art, type Style, styles, svg } from "./styles.ts";

/** The component's name: `file-plus` in the solid style is `FilePlusSolidIcon`. */
export function componentName(id: string, style: Style): string {
  const pascal = (words: string) =>
    words.replace(/(?:^|-)([a-z0-9])/g, (_, letter: string) => letter.toUpperCase());
  return `${pascal(id)}${style === "outline" ? "" : pascal(style)}Icon`;
}

/** The source of a drawing's module. Path data that several styles share is there once. */
export function moduleSource(id: string, arts: ReadonlyMap<Style, Art>, mirror = false): string {
  const uses = new Map<string, number>();
  for (const { tone, stroke, fill } of arts.values()) {
    for (const d of [tone?.d, stroke?.d, fill]) if (d) uses.set(d, (uses.get(d) ?? 0) + 1);
  }
  const shared = [...uses].filter(([, count]) => count > 1).map(([d]) => d);
  const data = (d: string) => {
    const index = shared.indexOf(d);
    return index < 0 ? JSON.stringify(d) : `d${index}`;
  };
  const lines = shared.map((d, index) => `const d${index} = ${JSON.stringify(d)};`);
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
  return `import { createIcon } from "../lib/create-icon.js";\n${lines.join("\n")}\n`;
}

const list = (id: string) => styles.map((style) => componentName(id, style)).join(", ");

/** The types of a drawing's module. An editor shows the title when the name is typed. */
export const moduleTypes = ({ id, title }: Pick<Made, "id" | "title">) =>
  `import type { Icon } from "../lib/create-icon.js";\n${styles
    .map(
      (style) =>
        `/** ${title}, ${style}. */\nexport declare const ${componentName(id, style)}: Icon;`,
    )
    .join("\n")}\n`;

/** The index, as a module or as its types. */
export const indexSource = (ids: readonly string[], types = false) =>
  `${types ? 'export type { Icon, IconProps } from "../lib/create-icon.js";\n' : ""}${ids
    .map((id) => `export { ${list(id)} } from "./${id}.js";`)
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
function isDone(print: string, out: string, count: number): boolean {
  const [folder, made] = readDone();
  return (
    folder === out &&
    made === print &&
    existsSync(out) &&
    // A module and its types for each drawing, and those of the index.
    readdirSync(out).length === 2 * count + 2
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
  if (print && isDone(print, out, all.length)) return [];

  const made = await makeAll(all, from, kept);
  const problems = made.flatMap((one) => one.problems.map((problem) => `${one.id}: ${problem}`));
  if (problems.length > 0) return problems;

  if (readDone()[0] === out) rmSync(doneFile);
  // Whatever an earlier build left there is gone, but only when the whole set is written.
  if (!ids) rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const one of made) {
    writeFileSync(join(out, `${one.id}.js`), moduleSource(one.id, one.arts, one.mirror));
    writeFileSync(join(out, `${one.id}.d.ts`), moduleTypes(one));
  }
  writeFileSync(join(out, "index.js"), indexSource(all));
  writeFileSync(join(out, "index.d.ts"), indexSource(all, true));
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
  let out = join(iconsFolder, "..", "dist", "icons");
  let plain: string | undefined;
  for (let index = 0; index < args.length; index++) {
    const arg = args[index] as string;
    const value = args[index + 1];
    if (arg === "--out" && value) out = args[++index] as string;
    else if (arg === "--svg" && value) plain = args[++index] as string;
    else if (arg.startsWith("--")) throw new Error(`${arg} isn't an option, or lacks its folder`);
    else ids.push(arg);
  }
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
