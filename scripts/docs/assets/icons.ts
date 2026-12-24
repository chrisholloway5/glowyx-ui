import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  type Art,
  DEFAULT_LOOK,
  iconStyles,
  svgCode,
} from "../../../apps/docs/src/site/icons/art.ts";
import { repo } from "../../items/load.ts";
import { type IconArts, type IconFacts, iconArts, iconFacts } from "../icons.ts";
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
  files.set("icons/tags.json", data(Object.fromEntries(facts.map(({ id, tags }) => [id, tags]))));
  for (const style of iconStyles) {
    const shapes = facts.map(({ id }): [string, Art] => [id, artsOf(id)[style]]);
    files.set(`icons/${style}.json`, data(Object.fromEntries(shapes)));
  }
  // One icon opened shows all its styles: this brings them without the five files of the whole set.
  for (const category of new Set(facts.map((one) => one.category))) {
    const shapes = facts
      .filter((one) => one.category === category)
      .map(({ id }) => [id, artsOf(id)]);
    files.set(`icons/categories/${category}.json`, data(Object.fromEntries(shapes)));
  }

  const top = "glowyx-icons";
  const about = facts.map(({ id, title, category, tags }) => ({ id, title, category, tags }));
  const both = [
    pack(`${top}/LICENSE.txt`, licence),
    pack(`${top}/icons.json`, `${JSON.stringify(about, null, 1)}\n`),
  ];
  const all = iconStyles.map((style) => {
    const packed = facts.map(({ id }) =>
      pack(`${top}/${style}/${id}.svg`, svgCode(artsOf(id)[style], DEFAULT_LOOK)),
    );
    files.set(`icons/glowyx-icons-${style}.zip`, zip([...both, ...packed]));
    return packed;
  });
  files.set("icons/glowyx-icons.zip", zip([...both, ...all.flat()]));
  return files;
}

/** icons/<style>.json, icons/categories/<category>.json, icons/tags.json, and the archives to download. */
export const iconFiles: AssetWriter = async (_, only) => {
  // No piece's page needs them.
  if (only) return new Map();
  const facts = iconFacts();
  const arts = await iconArts(facts.map(({ id }) => id));
  return iconFilesOf(facts, arts, readFileSync(join(repo, "LICENSE"), "utf8"));
};
