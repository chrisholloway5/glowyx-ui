/**
 * Makes the Figma kit: reads the library's components in a browser and builds the plugin with what it
 * read into apps/figma/dist, where Figma takes it from. Needs the built package (npm run build). With all
 * of them it also draws cover.png, the picture for the kit's page in Figma's Community.
 *   node scripts/figma/run.ts                     all of it. Only what has changed is read again
 *   node scripts/figma/run.ts button dialog       a kit of only these, to try something
 *     --icons 20        only so many icons
 *     --layers 1000     more or fewer layers for each component set than usual, for a file that has
 *                       room or that Figma finds too large
 *     --few 100         the same for Figma's free plan, where each set is there twice
 *     --again           reads them even if nothing has changed
 *     --built           takes the page of the pieces as it was built last
 * A component that Figma can't show truthfully is left out, and the last lines say why. What Figma's
 * file limits mean for the kit, and what a person does with it: the guide "Figma kit".
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import type { DrawnItem, Item } from "../../apps/docs/src/content/item.ts";
import { isDrawn } from "../../apps/docs/src/content/kinds.ts";
import { hashes } from "../docs/pictures/shots.ts";
import { drawingIds } from "../icons/drawing.ts";
import { type Library, loadLibrary, SOURCES } from "../items/library.ts";
import { repo } from "../items/load.ts";
import { componentGroups } from "../theme/tokens.ts";
import { makeCover } from "./cover.ts";
import { FEW, type Gathered, gather, LAYERS, layersOf } from "./gather.ts";
import { type IconCategory, readIcons } from "./icons.ts";
import { buildPlugin, OUT, PACKED } from "./plugin.ts";
import { readAll } from "./read-all.ts";
import { keepIcons, readKept, readKeptIcons, readKeptVariables } from "./store.ts";

const HERE = "scripts/figma";
/** What comes after a piece was read. A change to one of these reads nothing again. */
const LATER = [
  ...["check", "check-icons", "compare", "gather", "icons", "picture", "plugin", "run"],
  ...["small-kit", "small-page", "cover", "drawn", "hidden", "properties", "room", "zip"],
];
/** What reads a piece, with the pen that tries it out. A change to one of these reads every piece again. */
const READERS = [
  ...[HERE, `${HERE}/page`, `${HERE}/stand-in`].flatMap((folder) =>
    readdirSync(join(repo, folder))
      .filter((name) => name.endsWith(".ts") && !name.endsWith(".test.ts"))
      .filter((name) => !LATER.includes(name.slice(0, -3)))
      .map((name) => `${folder}/${name}`),
  ),
  "apps/figma/src/draw.ts",
];

const STYLES = [`${SOURCES}/styles/tokens.css`, `${SOURCES}/styles/theme-only.css`];

const short = (parts: readonly string[]) =>
  createHash("sha256").update(parts.join("\n")).digest("base64url").slice(0, 16);

/** Names the state of everything a piece in the kit is made from. */
export function kitHashes(library: Library): (item: DrawnItem) => string {
  const own = hashes(library, [...STYLES, ...READERS]);
  return (item) =>
    short([
      own(item),
      JSON.stringify(item),
      ...item.examples.map((name) => library.read(`apps/docs/src/examples/${name}.tsx`)),
    ]);
}

/** All icons. To work out the five styles of each takes minutes, for there are thousands. */
async function allIcons(library: Library, say: (line: string) => void): Promise<IconCategory[]> {
  const ids = drawingIds();
  const scripts = readdirSync(join(repo, "scripts", "icons"))
    .filter((name) => name.endsWith(".ts") && !name.endsWith(".test.ts"))
    .map((name) => `scripts/icons/${name}`);
  const paths = [
    ...ids.map((id) => `packages/ui/icons/${id}.json`),
    ...scripts,
    ...["icons", "shapes"].map((name) => `${HERE}/${name}.ts`),
  ];
  const hash = short(paths.map((path) => library.read(path)));
  const kept = readKeptIcons();
  if (kept?.hash === hash) return kept.icons;
  say(`${ids.length} icons to work out`);
  const icons = await readIcons(ids);
  keepIcons({ hash, icons });
  return icons;
}

/** Only so many of them. */
function someIcons(all: readonly IconCategory[], most: number): IconCategory[] {
  let left = most;
  return all.flatMap((category) => {
    const icons = category.icons.slice(0, left);
    left -= icons.length;
    return icons.length > 0 ? [{ ...category, icons }] : [];
  });
}

/** The state of the variables: of the sheets, of what reads them, and of what components have of their own. */
const variablesHash = (library: Library) =>
  short([
    ...[...STYLES, ...READERS].map((path) => library.read(path)),
    JSON.stringify(componentGroups(library.items)),
  ]);

export interface Wanted {
  ids: readonly string[];
  icons: number;
  /** The most layers of one set, and the most on a free plan. */
  layers: number;
  few: number;
  again: boolean;
  built: boolean;
}

const version = () =>
  (
    JSON.parse(readFileSync(join(repo, "packages", "ui", "package.json"), "utf8")) as {
      version: string;
    }
  ).version;

/** Reads what isn't read yet and puts the kit together. */
export async function makeKitData(
  { ids, icons, layers, few, again, built }: Wanted,
  say: (line: string) => void,
): Promise<Gathered & { failed: string[] }> {
  const library = await loadLibrary();
  const drawn = library.items.filter((item): item is DrawnItem & Item => isDrawn(item));
  const unknown = ids.filter((id) => !drawn.some((item) => item.id === id));
  if (unknown.length > 0) throw new Error(`No component is called ${unknown.join(", ")}`);
  const items = ids.length > 0 ? drawn.filter(({ id }) => ids.includes(id)) : drawn;
  const hashOf = kitHashes(library);
  const wanted = items
    .map((item) => ({ ...item, hash: hashOf(item) }))
    .filter(({ id, hash }) => again || readKept(id)?.hash !== hash);
  const hash = variablesHash(library);
  const known = readKeptVariables();
  let variables = known?.hash === hash ? known : undefined;
  let failed: string[] = [];
  if (wanted.length > 0 || !variables) {
    if (!built) {
      const { buildApp } = await import("../../packages/ui/e2e/pieces/build.ts");
      await buildApp();
    }
    say(`${wanted.length} of ${items.length} components to read`);
    const read = await readAll({ items: library.items, wanted, variables, hash, say });
    variables = read.variables;
    failed = read.failed;
  }
  return {
    failed,
    ...gather({
      items,
      ...{ layers, few },
      version: version(),
      variables,
      icons: icons > 0 ? someIcons(await allIcons(library, say), icons) : [],
      // What was read before a change that can't be read now is no part of this kit.
      kept: (id) => {
        const kept = readKept(id);
        const item = items.find((one) => one.id === id);
        return item && kept?.hash === hashOf(item) ? kept : undefined;
      },
    }),
  };
}

const megabytes = (bytes: number) => `${(bytes / 1e6).toFixed(1)} MB`;

async function main(): Promise<number> {
  const { positionals: ids, values } = parseArgs({
    allowPositionals: true,
    options: {
      icons: { type: "string", default: "Infinity" },
      layers: { type: "string", default: String(LAYERS) },
      few: { type: "string", default: String(FEW) },
      again: { type: "boolean", default: false },
      built: { type: "boolean", default: false },
    },
  });
  const { again, built } = values;
  const [icons, layers, few] = [values.icons, values.layers, values.few].map(Number) as [
    ...[number, number, number],
  ];
  const { kit, left, failed } = await makeKitData(
    { ids, icons, layers, few, again, built },
    (line) => console.log(line),
  );
  const { bytes, zipped } = await buildPlugin(kit);
  // The picture for Figma's Community has the numbers of the whole kit.
  if (ids.length === 0) await makeCover(kit, OUT);
  const sets = Object.values(kit.parts).flatMap(({ component }) => component.sets);
  const nodes = sets.flatMap(({ variants }) => variants.map(({ node }) => node));
  const drawn = nodes.reduce((sum, node) => sum + layersOf(node), 0);
  const symbols = kit.icons.reduce((sum, { count }) => sum + count, 0);
  for (const [id, why] of Object.entries(left)) console.log(`Not in the kit: ${id}, ${why}`);
  for (const line of failed) console.error(line);
  console.log(
    [
      `${kit.variables.length} variables, ${kit.textStyles.length} text styles, ${kit.effectStyles.length} shadows,`,
      `${symbols} icons, ${Object.keys(kit.parts).length} components with ${nodes.length} variants and ${drawn} layers.`,
      `The plugin is in ${OUT} (${megabytes(bytes)}), and as ${PACKED}.zip (${megabytes(zipped)}).`,
    ].join(" "),
  );
  return failed.length > 0 ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  process.exitCode = await main();
