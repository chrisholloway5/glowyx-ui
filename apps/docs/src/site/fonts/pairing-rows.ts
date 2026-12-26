import type { FontItem } from "../../content/item.ts";
import { idOf } from "./family";
import type { LineRow, LineTables } from "./font-lines";
import type { Family } from "./order";
import type { PairingRow, PairingTables } from "./pairing-cards";
import { codes, pages } from "./pairing-look";
import { ownSpecimen } from "./specimens";
import { headingWeight } from "./weights";

/** The pairings as the page brings them. The rows of their fonts travel once, with the gallery's lines. */
export function pairingRows(
  pairings: readonly FontItem[],
  lines: ReadonlyMap<Family, LineRow>,
  tables: LineTables,
): { pairings: PairingRow[]; tables: PairingTables } {
  const byId = new Map([...lines].map(([item, line]) => [item.id, { item, line }]));
  const rows = pairings.map(({ id, title, description, pairing }): PairingRow => {
    const fontAt = (part = "") => {
      const found = byId.get(part);
      if (!found) throw new Error(`${id}: there is no font "${part}"`);
      return found;
    };
    const name = title.replace(/ Pairing$/, "");
    if (id !== idOf(`Pairing ${name}`)) throw new Error(`${id}: the id has to be the title's`);
    const heading = fontAt(pairing?.heading);
    const other = pairing?.arabic ?? pairing?.script;
    const own = other ? ownSpecimen(fontAt(other).item) : undefined;
    return [
      name,
      description,
      headingWeight(heading.item),
      heading.line,
      fontAt(pairing?.body).line,
      fontAt(pairing?.mono).line,
      own ? { font: fontAt(other).line, lang: own.lang, rtl: own.rtl, text: own.text } : null,
    ];
  });
  return { pairings: rows, tables: { ...tables, pages, codes } };
}
