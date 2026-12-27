/**
 * fonts/<id>.css and the files it names, for every font that has an entry, from their npm packages:
 * a visitor's browser asks no other host for them. scripts/docs/font-files.json says which version of
 * each package and has its checksum, and what the pages say of its files. A font that isn't in it yet
 * is added in its newest version: commit that.
 *   node scripts/docs/assets/fonts.ts --newest     takes the newest version of every package
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { elsewhere } from "../../../apps/docs/src/content/addresses.ts";
import type { FontItem, Item } from "../../../apps/docs/src/content/item.ts";
import { axesFamilyOf, familyOf, stackOf } from "../../../apps/docs/src/site/fonts/family.ts";
import { italicFile } from "../../../apps/docs/src/site/fonts/install.ts";
import { hasSign, signsOf, writeSigns } from "../../../apps/docs/src/site/fonts/signs.ts";
import { inManyFiles, ownTexts, specimens } from "../../../apps/docs/src/site/fonts/specimens.ts";
import { titled } from "../../../apps/docs/src/theme/wear.ts";
import { loadItems, repo } from "../../items/load.ts";
import { type Face, faceRule, facesIn, isFor, withoutRange } from "../fonts/faces.ts";
import { newest, openPackage, type Pinned } from "../fonts/package.ts";
import { pointsIn } from "../fonts/woff2.ts";
import type { AssetWriter } from "../pages/types.ts";

/** What font-files.json keeps of a package. */
export interface FontFiles extends Pinned {
  /** The files that the site has, in bytes. */
  files: Readonly<Record<string, number>>;
  /** The one with every axis, for Latin letters. */
  axes?: Readonly<Record<string, number>>;
  /** Its italics for Latin letters, in the regular weight where it has several files. */
  italic?: Readonly<Record<string, number>>;
  /**
   * For a font of another script than Latin: what its letters weigh, in one weight. Of a font in a
   * hundred files it is the usual file.
   */
  own?: number;
  /** What they can write, as site/fonts/signs.ts writes it. */
  signs: string;
}

export const FONT_FILES = join(repo, "scripts", "docs", "font-files.json");

/** The text of font-files.json, or nothing before it is first written. */
const keptText = () => (existsSync(FONT_FILES) ? readFileSync(FONT_FILES, "utf8") : "");

export const readFontFiles = (): Readonly<Record<string, FontFiles>> =>
  JSON.parse(keptText() || "{}");

const isFont = (item: Item): item is FontItem => item.kind === "font";

/** The fonts that a pairing is made of, each once. */
export const partsOf = ({ pairing }: FontItem): string[] => [
  ...new Set(Object.values(pairing ?? {})),
];

/** These fonts, and those that their pages show beside them. */
function withOthers(fonts: readonly FontItem[], only?: ReadonlySet<string>): FontItem[] {
  if (!only) return [...fonts];
  const wanted = new Set<string>();
  for (const font of fonts.filter(({ id }) => only.has(id))) {
    wanted.add(font.id);
    for (const id of partsOf(font)) wanted.add(id);
    for (const { font: id } of font.about?.goesWith ?? []) wanted.add(id);
    for (const { id } of fonts.filter((other) => partsOf(other).includes(font.id))) wanted.add(id);
  }
  for (const id of [...wanted]) {
    const font = fonts.find((each) => each.id === id);
    for (const part of font ? partsOf(font) : []) wanted.add(part);
  }
  return fonts.filter(({ id }) => wanted.has(id));
}

/** The stylesheets that an app imports: one for a variable font, else one for each weight. */
export const sheetsOf = ({ font }: FontItem): string[] =>
  font.weights?.map((weight) => `${weight}.css`) ?? ["index.css"];

const LATIN = /-latin-(?!ext)/;

/** Signs that Google has cut off, so that no app with next/font has them: often more than the letters weigh. */
const EXTRA = /-extra-/;

/**
 * Of a font in a hundred files, only those that our own texts need. One that isn't cut at all has every
 * sign in its one file, though its stylesheet names those of Latin letters alone. A newer package has it
 * in two files, each for its own signs. Of the others, all that Google serves too.
 */
export function shown(
  { about, font }: Pick<FontItem, "about" | "font">,
  faces: readonly Face[],
): readonly Face[] {
  if (about?.sliced) {
    // A font for code may have Japanese signs beside the Latin letters that it is made for.
    const text = about.scripts
      .filter((script) => inManyFiles.has(script))
      .map((script) => `${specimens[script]?.line}${specimens[script]?.text}`)
      .join("");
    return faces.filter((face) => LATIN.test(face.file) || isFor(face, text));
  }
  const extra = faces.filter(({ file }) => EXTRA.test(file));
  if (font.subsets.length > 0) return faces.filter((face) => !extra.includes(face));
  return extra.length > 0 ? faces : faces.map(withoutRange);
}

/** What a browser loads for a text in the script that the font is made for. */
function ownBytes(item: FontItem, faces: readonly Face[], sizes: Readonly<Record<string, number>>) {
  const { about, font } = item;
  const text = ownTexts(item);
  if (!text) return undefined;
  const weight = font.weights?.find((each) => each === "400") ?? font.weights?.[0];
  const needed = faces
    .filter((face) => !weight || face.file.includes(`-${weight}-`))
    // One that isn't cut has everything in the file for Latin letters.
    .filter((face) => !face.range || (!LATIN.test(face.file) && isFor(face, text)))
    .map(({ file }) => sizes[file] ?? 0);
  const all = needed.reduce((sum, size) => sum + size, 0);
  return about?.sliced ? Math.round(all / needed.length) : all;
}

interface Made {
  row: FontFiles;
  /** By name: the woff2 files and the licence. */
  files: ReadonlyMap<string, Buffer>;
  /** The @font-face rules. */
  css: string;
  /** Those of the file with every axis. */
  axesCss?: string;
  /** That of its italics. */
  italicCss?: string;
}

const bytesOf = (files: ReadonlyMap<string, Buffer>, faces: readonly Face[]) =>
  Object.fromEntries(faces.map(({ file }) => [file, files.get(file)?.length ?? 0]));

async function make(item: FontItem, kept: FontFiles | undefined, base: string): Promise<Made> {
  const { font, about, id } = item;
  const { version, integrity } = kept ?? (await newest(font.dependency));
  const open = openPackage(font.dependency, { version, integrity });
  const facesOf = async (sheet: string) => facesIn((await open(sheet)).toString("utf8"));

  const all = (await Promise.all(sheetsOf(item).map(facesOf))).flat();
  const faces = shown(item, all);
  const axes = about?.axesCss
    ? (await facesOf(about.axesCss)).filter(({ file }) => LATIN.test(file))
    : [];
  const italics = about?.italic
    ? (await facesOf(italicFile(font))).filter(({ file }) => LATIN.test(file))
    : [];

  const files = new Map<string, Buffer>();
  for (const { file } of [...faces, ...axes, ...italics])
    files.set(file, await open(`files/${file}`));

  const sizes = bytesOf(files, faces);
  const same = kept && Object.keys(kept.files).join() === Object.keys(sizes).join();
  // A browser asks a file only for the signs in its range, whatever else it holds.
  const signs = () =>
    writeSigns(
      signsOf(
        faces.flatMap(({ file, range }) =>
          [...pointsIn(files.get(file) as Buffer)].filter(
            (point) => !range || hasSign(range, point),
          ),
        ),
      ),
    );
  const folder = `${base}/fonts/${id}`;
  const own = ownBytes(item, faces, sizes);
  return {
    row: {
      version,
      integrity,
      files: sizes,
      ...(axes.length > 0 && { axes: bytesOf(files, axes) }),
      ...(italics.length > 0 && { italic: bytesOf(files, italics) }),
      ...(own && { own }),
      signs: same ? kept.signs : signs(),
    },
    files: files.set("licence.txt", await open("LICENSE")),
    css: faces.map((face) => faceRule(familyOf(font), folder, face)).join("\n"),
    ...(axes.length > 0 && {
      axesCss: axes.map((face) => faceRule(axesFamilyOf(font), folder, face)).join("\n"),
    }),
    // Under the font's own name: `font-style: italic` finds them there.
    ...(italics.length > 0 && {
      italicCss: italics.map((face) => faceRule(familyOf(font), folder, face)).join("\n"),
    }),
  };
}

/** What puts a pairing on the site: the variables of its fonts, and what is set in each. */
export function pairingRules(item: FontItem, byId: ReadonlyMap<string, FontItem>): string {
  const { pairing } = item;
  const fontOf = (id = "") => {
    const found = byId.get(id);
    if (!found) throw new Error(`${item.id}: there is no font "${id}"`);
    return found.font;
  };
  if (!pairing) return "";
  const [heading, body, mono] = [pairing.heading, pairing.body, pairing.mono].map(fontOf) as [
    FontItem["font"],
    FontItem["font"],
    FontItem["font"],
  ];
  // The site's own text is set in --font-archivo, wherever Tailwind's class is.
  const other = pairing.arabic ?? pairing.script;
  const text = other
    ? `"${familyOf(fontOf(pairing.body))}", ${stackOf(fontOf(other))}`
    : stackOf(body);
  const headings = other ? `"${familyOf(heading)}", ${stackOf(fontOf(other))}` : stackOf(heading);
  return [
    `html:root{--font-heading:${headings};--font-sans:${text};--font-mono:${stackOf(mono)};--font-archivo:${text}}`,
    "html:root body{font-family:var(--font-sans)}",
    // A heading in a font of one weight stays as it was drawn, without a bold made up by the browser.
    "html:root :is(h1,h2,h3,h4,h5,h6){font-family:var(--font-heading);font-synthesis-weight:none}",
    "html:root :is(code,kbd,pre,samp){font-family:var(--font-mono)}",
  ].join("\n");
}

/** Runs a few at a time: the registry is asked for some hundred packages when nothing is kept yet. */
async function fewAtOnce<T, R>(all: readonly T[], run: (one: T) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  let next = 0;
  const worker = async () => {
    while (next < all.length) {
      const at = next++;
      results[at] = await run(all[at] as T);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  return results;
}

const inOrder = (rows: Readonly<Record<string, FontFiles>>) =>
  Object.fromEntries(Object.entries(rows).sort(([a], [b]) => (a < b ? -1 : 1)));

/** Everything under fonts/, and what font-files.json should say. */
export async function makeFonts(
  all: readonly Item[],
  kept: Readonly<Record<string, FontFiles>>,
  { only, base = "" }: { only?: ReadonlySet<string>; base?: string } = {},
) {
  const fonts = all.filter(isFont);
  const byId = new Map(fonts.map((font) => [font.id, font]));
  const wanted = withOthers(fonts, only);
  const families = wanted.filter(({ pairing }) => !pairing);
  const rows: Record<string, FontFiles> = {};
  const files = new Map<string, string | Uint8Array>();
  const css = new Map<string, string>();

  const made = await fewAtOnce(families, (item) => make(item, kept[item.font.dependency], base));
  for (const [i, item] of families.entries()) {
    const { row, files: own, css: rules, axesCss, italicCss } = made[i] as Made;
    rows[item.font.dependency] = row;
    css.set(item.id, rules);
    // The title is for whoever wears the font: the header names it.
    files.set(`fonts/${item.id}.css`, `${titled(item.title, rules)}\n`);
    if (axesCss) files.set(`fonts/${item.id}/axes.css`, `${axesCss}\n`);
    if (italicCss) files.set(`fonts/${item.id}/italic.css`, `${italicCss}\n`);
    for (const [name, content] of own) files.set(`fonts/${item.id}/${name}`, content);
  }
  for (const item of wanted.filter(({ pairing }) => pairing)) {
    const rules = [...partsOf(item).map((id) => css.get(id)), pairingRules(item, byId)];
    files.set(`fonts/${item.id}.css`, `${titled(item.title, rules.join("\n"))}\n`);
  }

  const known = { ...kept, ...rows };
  const names = new Set<string>(fonts.map(({ font }) => font.dependency));
  const next = inOrder(
    Object.fromEntries(Object.entries(known).filter(([name]) => names.has(name))),
  );
  const signs = fonts.flatMap(({ id, font, pairing }) => {
    const row = next[font.dependency];
    return row && !pairing ? [[id, row.signs]] : [];
  });
  files.set("fonts/signs.json", JSON.stringify(Object.fromEntries(signs)));
  return { files, rows: next };
}

function keep(rows: Readonly<Record<string, FontFiles>>) {
  const text = `${JSON.stringify(rows, null, 2)}\n`;
  if (keptText() === text) return;
  writeFileSync(FONT_FILES, text);
  console.log("scripts/docs/font-files.json has changed: commit it");
}

export const fontFiles: AssetWriter = async (all, only) => {
  // A sheet is also put into a page as text, and from there only a whole address leads to another host.
  const base = elsewhere("/fonts/") || (process.env.DOCS_BASE_PATH ?? "");
  const { files, rows } = await makeFonts(all, readFontFiles(), { ...(only && { only }), base });
  keep(rows);
  return files;
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const kept = process.argv.includes("--newest") ? {} : readFontFiles();
  const { files, rows } = await makeFonts(await loadItems(), kept);
  keep(rows);
  const bytes = [...files.values()].reduce((sum, file) => sum + Buffer.byteLength(file), 0);
  console.log(`${files.size} files, ${(bytes / 1e6).toFixed(1)} MB`);
}
