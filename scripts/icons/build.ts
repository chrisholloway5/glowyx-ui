/**
 * Writes the icons into packages/ui/dist/icons: one module per drawing with a component for each
 * style, their types, and an index of them all. Run: `node scripts/icons/build.ts [ids]`, without ids
 * for the whole set. `--out <folder>` writes somewhere else; `--svg <folder>` also writes a plain SVG
 * file for each icon, `<style>/<id>.svg`, and icons.json with their titles, categories and tags.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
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

export interface BuildOptions {
  ids?: readonly string[];
  from?: string;
  out: string;
  svg?: string | undefined;
}

/** Builds some or all drawings. Returns what is wrong, and then has written nothing. */
export function build({ ids, from = iconsFolder, out, svg: plain }: BuildOptions): string[] {
  const drawings = (ids ?? drawingIds(from)).map((id) => readDrawing(id, from));
  const problems = drawings.flatMap(({ id, problems }) =>
    problems.map((problem) => `${id}: ${problem}`),
  );
  const owners = new Map<string, string>();
  for (const { id } of drawings) {
    for (const style of styles) {
      const name = componentName(id, style);
      const owner = owners.get(name);
      if (owner) problems.push(`${id}: ${name} is also the name of an icon of ${owner}`);
      owners.set(name, id);
    }
  }
  if (problems.length > 0) return problems;

  // Whatever an earlier build left there is gone, but only when the whole set is written.
  if (!ids) rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  if (plain) for (const style of styles) mkdirSync(join(plain, style), { recursive: true });
  for (const one of drawings) {
    const arts = new Map(styles.map((style) => [style, art(one, style)]));
    writeFileSync(join(out, `${one.id}.js`), moduleSource(one.id, arts, one.mirror));
    writeFileSync(join(out, `${one.id}.d.ts`), moduleTypes(one));
    if (!plain) continue;
    for (const [style, drawn] of arts) {
      writeFileSync(join(plain, style, `${one.id}.svg`), svg(drawn));
    }
  }
  const all = drawings.map(({ id }) => id);
  writeFileSync(join(out, "index.js"), indexSource(all));
  writeFileSync(join(out, "index.d.ts"), indexSource(all, true));
  if (plain) {
    const about = drawings.map(({ id, title, category, tags, mirror }) => ({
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
