import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  type RegistryItem,
  targetPath,
  withAllItNeeds,
  withDefaultAliases,
} from "../../../apps/docs/src/content/copied-file.ts";
import type { Item } from "../../../apps/docs/src/content/item.ts";
import { themeSort } from "../../../apps/docs/src/content/kinds.ts";
import {
  type CodeFile,
  codeFile,
  copiedFile,
  partsOf,
} from "../../../apps/docs/src/site/code/code-file.ts";
import { colorCode, langOf } from "../../../apps/docs/src/site/code/color.ts";
import { type PackedRuns, pack } from "../../../apps/docs/src/site/code/runs.ts";
import { withoutNotes } from "../../../apps/docs/src/site/code/without-notes.ts";
import { blockFiles, loadLibrary } from "../../items/library.ts";
import { repo } from "../../items/load.ts";
import { CACHE, keptIn } from "../kept.ts";
import type { AssetWriter } from "../pages/types.ts";
import { ownSizes } from "../sizes.ts";

/** Give this a new number when the colours or the form of the files change. */
const HOW = "code 1";

function readItem(registry: string, id: string): RegistryItem {
  const path = join(registry, `${id}.json`);
  if (!existsSync(path)) {
    throw new Error(`${path} isn't there: scripts/registry/build.ts --out apps/docs/public first`);
  }
  return JSON.parse(readFileSync(path, "utf8"));
}

/**
 * code/ours/ and code/copied/: every file that a page shows on demand, already coloured. Ours are the
 * examples of a piece or the files of a section, all in one file. Copied are the files of all pieces, as the
 * CLI writes them: the colours alone, by registry item, since the text of each is in the registry. And
 * code/sizes.json: what each piece's own file weighs.
 */
export async function codeOf(
  all: readonly Item[],
  only?: ReadonlySet<string>,
  { registry = join(repo, "apps", "docs", "public", "r"), cache = CACHE } = {},
): Promise<ReadonlyMap<string, string>> {
  const library = await loadLibrary();
  const kept = keptIn(cache);
  const written = new Map<string, string>();
  /** Nothing for a kind of file that has no colours. */
  const colored = async (path: string, text: string): Promise<PackedRuns | undefined> => {
    const lang = langOf(path);
    if (!lang) return undefined;
    const json = await kept.of(`${HOW} ${lang}`, text, async () =>
      JSON.stringify(pack(await colorCode(text, lang))),
    );
    return JSON.parse(json);
  };
  /** The address without its first slash is the file's place in public/. */
  const placeOf = (file: CodeFile) => partsOf(file)[0].slice(1);

  // The registry lists what has files to copy. A theme's and a font's page print their few lines.
  const { items } = JSON.parse(library.read("registry.json")) as { items: { name: string }[] };
  const copyable = new Set(items.map(({ name }) => name));
  const wanted = all.filter(({ id }) => !only || only.has(id));
  for (const item of wanted) {
    const ours = [
      ...(item.kind === "block" ? blockFiles(library, item.id) : []),
      ...("examples" in item
        ? item.examples.map((key) => `apps/docs/src/examples/${key}.tsx`)
        : []),
      // The file of a preset, a mode or a style that the CLI doesn't have.
      ...(item.kind === "theme" && themeSort(item.id) !== "theme" && !copyable.has(item.id)
        ? [`packages/ui/src/themes/${item.id}.css`]
        : []),
    ];
    const held: Record<string, PackedRuns> = {};
    for (const path of ours) {
      const packed = await colored(path, withoutNotes(library.read(path)));
      const [, name] = partsOf(codeFile(item.id, path));
      if (held[name]) throw new Error(`${item.id} shows two files with the name ${name}`);
      if (packed) held[name] = packed;
    }
    if (ours.length > 0) written.set(placeOf(codeFile(item.id, "")), JSON.stringify(held));
  }

  const { items: brought } = withAllItNeeds(
    wanted.map(({ id }) => id).filter((id) => copyable.has(id)),
    (id) => readItem(registry, id),
  );
  for (const id of brought) {
    const inks: Record<string, string> = {};
    for (const file of readItem(registry, id).files) {
      const path = targetPath(file.path);
      const packed = await colored(path, withDefaultAliases(file.content));
      if (packed) inks[path] = packed[0];
    }
    written.set(placeOf(copiedFile(id, "")), JSON.stringify(inks));
  }

  const sizes = await ownSizes(
    library,
    wanted.map(({ id }) => id),
    kept,
  );
  written.set("code/sizes.json", JSON.stringify(sizes));
  if (!only) kept.prune();
  return written;
}

export const codeFiles: AssetWriter = (all, only) => codeOf(all, only);
