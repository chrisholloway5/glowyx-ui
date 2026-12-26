import type { FontItem } from "../../content/item.ts";
import { fontFiles } from "../../generated/font-files";
import { inKb } from "./facts";
import { familyOf, idOf } from "./family";
import type { LineRow, LineTables } from "./font-lines";
import { classTitles, type Family, isLatin } from "./order";
import { LINE, ownSpecimen } from "./specimens";

/** What the letters that a font is made for weigh: 20 kB of Latin ones say nothing of a font for Urdu. */
const kbOf = (item: Family) =>
  isLatin(item) ? (item.about.latinKb ?? 0) : inKb(fontFiles[item.id]?.ownBytes ?? 0);

/** The place of a value in a list, which gets it when it hasn't it yet. */
function placeIn<T>(list: T[], value: T): number {
  const text = JSON.stringify(value);
  const at = list.findIndex((each) => JSON.stringify(each) === text);
  return at < 0 ? list.push(value) - 1 : at;
}

const suffixOf = (font: FontItem["font"]) => familyOf(font).slice(font.family.length);

/** The lines of these fonts as the page brings them, and what they have in common. */
export function lineRows(families: readonly Family[]): {
  lines: ReadonlyMap<Family, LineRow>;
  tables: LineTables;
} {
  const classes = Object.entries(classTitles);
  const scripts: (readonly string[])[] = [];
  const stacks: LineTables["stacks"][number][] = [];
  const owns: LineTables["owns"][number][] = [{ text: LINE }];
  const lines = families.map((item): readonly [Family, LineRow] => {
    const { id, title, font, about } = item;
    if (title !== font.family || id !== idOf(title))
      throw new Error(`${id}: the title has to be the family's name, and the id that name`);
    const own = ownSpecimen(item);
    return [
      item,
      [
        title,
        classes.findIndex(([name]) => name === about.class),
        placeIn(scripts, about.scripts),
        placeIn(stacks, [suffixOf(font), font.fallback]),
        own ? placeIn(owns, { text: own.line, lang: own.lang, rtl: own.rtl }) : 0,
        about.sliced ? null : kbOf(item),
      ],
    ];
  });
  return { lines: new Map(lines), tables: { classes, scripts, stacks, owns } };
}
