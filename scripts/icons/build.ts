/**
 * Writes the icons into packages/ui/dist/icons: one module per drawing with a component for each
 * style, their types, and an index of them all. A drawing that hasn't changed comes from what an
 * earlier build kept in node_modules/.cache, because working out five styles takes time. Run: `node scripts/icons/build.ts [ids]`, without ids
 * for the whole set. `--out <folder>` writes somewhere else; `--svg <folder>` also writes a plain SVG
 * file for each icon, `<style>/<id>.svg`, and icons.json with their titles, categories and tags.
 */
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { type Drawing, drawingIds, iconsFolder, readDrawing } from "./drawing.ts";
import { type Art, art, type Style, styles, svg } from "./styles.ts";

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
export const moduleTypes = ({ id, title }: Pick<Drawing, "id" | "title">) =>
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

/** What a drawing becomes, kept under the hash of everything that it is made from. */
interface Kept {
  hash: string;
  source: string;
  types: string;
}

const pathkit = createRequire(import.meta.url).resolve("pathkit-wasm/package.json");
/** Beside the installed packages, so that checkouts which share those share this too. */
const keptFile = join(dirname(realpathSync(pathkit)), "..", ".cache", "glowyx", "icons.json");
/** Says what the last build of the whole set wrote in this checkout, and where. */
const doneFile = join(iconsFolder, "../../../node_modules/.cache/glowyx/icons-done.txt");

function readKept(file: string): Record<string, Kept> {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    // There is none yet, or it is broken: every drawing is worked out again.
    return {};
  }
}

/** Another build may read or write the file at this moment, so it changes in one step. */
function writeKept(file: string, kept: Record<string, Kept>): void {
  const own = `${file}.${process.pid}`;
  try {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(own, JSON.stringify(kept));
    renameSync(own, file);
  } catch {
    // The icons are written all the same, and the next build takes longer.
    rmSync(own, { force: true });
  }
}

/** The hash of all that decides, beside a drawing's own file, what becomes of it. */
function hashOfTools(from: string): string {
  const files = (folder: string, ending: RegExp) =>
    existsSync(folder)
      ? readdirSync(folder)
          .filter((name) => ending.test(name))
          .sort()
          .map((name) => join(folder, name))
      : [];
  const hash = createHash("sha256");
  for (const file of [
    pathkit,
    ...files(import.meta.dirname, /(?<!\.test)\.ts$/),
    ...files(join(from, "parts"), /\.json$/),
  ]) {
    hash.update(`${file.replace(/^.*[\\/]/, "")}\0`).update(readFileSync(file));
  }
  return hash.digest("hex");
}

/**
 * Changes when a drawing comes, goes or is saved again. It doesn't open their files, because opening
 * a thousand takes seconds on a busy machine.
 */
function printOf(ids: readonly string[], from: string, tools: string): string {
  const hash = createHash("sha256").update(tools);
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
  /** The file that keeps what a build made. Default: one in node_modules/.cache. */
  kept?: string;
}

/** Builds some or all drawings. Returns what is wrong, and then has written nothing. */
export function build(options: BuildOptions): string[] {
  const { ids, from = iconsFolder, out, svg: plain, kept: file = keptFile } = options;
  const all = ids ?? drawingIds(from);
  const owners = new Map<string, string>();
  const problems: string[] = [];
  for (const id of all) {
    for (const style of styles) {
      const name = componentName(id, style);
      const owner = owners.get(name);
      if (owner) problems.push(`${id}: ${name} is also the name of an icon of ${owner}`);
      owners.set(name, id);
    }
  }

  const tools = hashOfTools(from);
  const print = ids || plain ? undefined : printOf(all, from, tools);
  if (print && problems.length === 0 && isDone(print, out, all.length)) return [];
  const hashOf = (id: string) => {
    const own = join(from, `${id}.json`);
    const text = existsSync(own) ? readFileSync(own) : "";
    return createHash("sha256").update(`${tools}\0${id}\0`).update(text).digest("hex");
  };
  const kept = readKept(file);
  // Plain files need the drawings themselves.
  const fresh = new Map(
    all
      .map((id) => [id, hashOf(id)] as const)
      .filter(([id, hash]) => plain || kept[id]?.hash !== hash)
      .map(([id, hash]) => [id, { hash, one: readDrawing(id, from) }]),
  );
  for (const [id, { one }] of fresh) {
    problems.push(...one.problems.map((problem) => `${id}: ${problem}`));
  }
  if (problems.length > 0) return problems;

  if (readDone()[0] === out) rmSync(doneFile);
  // Whatever an earlier build left there is gone, but only when the whole set is written.
  if (!ids) rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  if (plain) for (const style of styles) mkdirSync(join(plain, style), { recursive: true });
  for (const [id, { hash, one }] of fresh) {
    const arts = new Map(styles.map((style) => [style, art(one, style)]));
    kept[id] = { hash, source: moduleSource(id, arts, one.mirror), types: moduleTypes(one) };
    if (!plain) continue;
    for (const [style, drawn] of arts) writeFileSync(join(plain, style, `${id}.svg`), svg(drawn));
  }
  for (const id of all) {
    const made = kept[id];
    if (!made) continue;
    writeFileSync(join(out, `${id}.js`), made.source);
    writeFileSync(join(out, `${id}.d.ts`), made.types);
  }
  writeFileSync(join(out, "index.js"), indexSource(all));
  writeFileSync(join(out, "index.d.ts"), indexSource(all, true));
  if (fresh.size > 0) writeKept(file, kept);
  if (print) {
    mkdirSync(dirname(doneFile), { recursive: true });
    writeFileSync(doneFile, `${out}\n${print}`);
  }
  if (plain) {
    const about = Array.from(fresh.values(), ({ one: { id, title, category, tags, mirror } }) => ({
      id,
      title,
      category,
      tags,
      ...(mirror && { mirror }),
    }));
    writeFileSync(join(plain, "icons.json"), `${JSON.stringify({ styles, icons: about })}\n`);
  }
  return [];
}

function run(args: string[]): void {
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
  const problems = build({ ...(ids.length > 0 && { ids }), out, svg: plain });
  for (const problem of problems) console.error(problem);
  if (problems.length > 0) process.exitCode = 1;
  else {
    const count = ids.length || drawingIds().length;
    console.log(
      `icons ok (${count} drawings × ${styles.length} styles = ${count * styles.length})`,
    );
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) run(process.argv.slice(2));
