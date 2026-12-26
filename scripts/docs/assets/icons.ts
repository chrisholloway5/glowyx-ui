import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  type Art,
  DEFAULT_LOOK,
  iconStyles,
  svgCode,
} from "../../../apps/docs/src/site/icons/art.ts";
import { repo } from "../../items/load.ts";
import { type IconArts, type IconFacts, iconArts, iconFacts, listOf, tagsOf } from "../icons.ts";
import type { AssetWriter } from "../pages/types.ts";
import { pack, zip } from "../zip.ts";

const data = (value: unknown) => `${JSON.stringify(value)}\n`;

/** What the pages fetch of the icons, and the archives to download. */
export function iconFilesOf(
  facts: readonly IconFacts[],
  arts: IconArts,
  licence: string,
): Map<string, string | Uint8Array> {
  const files = new Map<string, string | Uint8Array>();
  const artsOf = (id: string) => {
    const found = arts.get(id);
    if (!found) throw new Error(`No shapes for the icon "${id}"`);
    return found;
  };
  const list = listOf(facts);
  files.set("icons/names.json", data(list));
  files.set("icons/tags.json", data(tagsOf(facts)));
  // The shapes stand once. All of a style in one file would be a megabyte for ten thousand icons, of
  // which a window shows a hundred.
  for (const [category, names] of list) {
    for (const style of iconStyles) {
      const shapes = names.map(([id]): [string, Art] => [id, artsOf(id)[style]]);
      files.set(`icons/${style}/${category}.json`, data(Object.fromEntries(shapes)));
    }
  }

  const top = "glowyx-icons";
  const about = facts.map(({ id, title, category, tags }) => ({ id, title, category, tags }));
  const both = [
    pack(`${top}/LICENSE.txt`, licence),
    pack(`${top}/icons.json`, `${JSON.stringify(about, null, 1)}\n`),
  ];
  // One for each style and none of all: it would hold the same once more, 21 MB for ten thousand icons.
  for (const style of iconStyles) {
    const packed = facts.map(({ id }) =>
      pack(`${top}/${style}/${id}.svg`, svgCode(artsOf(id)[style], DEFAULT_LOOK)),
    );
    files.set(`icons/glowyx-icons-${style}.zip`, zip([...both, ...packed]));
  }
  return files;
}

/** icons/names.json, icons/tags.json, icons/<style>/<category>.json, and the archives to download. */
export const iconFiles: AssetWriter = async (_, only) => {
  // No piece's page needs them.
  if (only) return new Map();
  const facts = iconFacts();
  const arts = await iconArts(facts.map(({ id }) => id));
  return iconFilesOf(facts, arts, readFileSync(join(repo, "LICENSE"), "utf8"));
};
