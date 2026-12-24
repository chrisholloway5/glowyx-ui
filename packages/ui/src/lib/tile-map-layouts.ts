import type { ChartPointer } from "../hooks/use-chart-cursor.js";
import { round } from "./chart-utils.js";

/** A place on a map of tiles. */
export interface TilePlace {
  /** Its code in the data, such as "VT". The data may also give `short` or `name`. */
  id: string;
  /** Read, and shown in the tooltip. */
  name: string;
  /** Written on the tile: two or three letters. */
  short: string;
  /** Counted from the left. */
  column: number;
  /** Counted from the top. Of hexagons, those in odd rows stand half a tile further to the right. */
  row: number;
}

/** Reads "VT Vermont 9 1" for each place, with "=UK" after a code that isn't what one writes. */
const read = (text: string): readonly TilePlace[] =>
  text.split("|").map((line) => {
    const [, id = "", short, name = "", column, row] =
      /^(\w+)(?:=(\w+))? (.+) (\d+) (\d+)$/.exec(line) ?? [];
    return { id, name, short: short ?? id, column: Number(column), row: Number(row) };
  });

/**
 * The layouts that Tile Map has by name: the fifty states of the United States with the District of Columbia, by their
 * postal codes, and 41 countries of Europe by ISO's two letters. To add a place, leave one out or name them in another
 * language, change a copy: `tileLayouts.europe.map(…)`.
 */
export const tileLayouts = {
  "us-states": /* @__PURE__ */ read(
    "AK Alaska 0 0|ME Maine 10 0|WI Wisconsin 5 1|MI Michigan 6 1|NY New York 8 1|VT Vermont 9 1|NH New Hampshire 10 1|WA Washington 0 2|ID Idaho 1 2|MT Montana 2 2|ND North Dakota 3 2|MN Minnesota 4 2|IL Illinois 5 2|IN Indiana 6 2|OH Ohio 7 2|PA Pennsylvania 8 2|CT Connecticut 9 2|MA Massachusetts 10 2|OR Oregon 0 3|NV Nevada 1 3|WY Wyoming 2 3|SD South Dakota 3 3|IA Iowa 4 3|MO Missouri 5 3|KY Kentucky 6 3|WV West Virginia 7 3|MD Maryland 8 3|NJ New Jersey 9 3|RI Rhode Island 10 3|CA California 0 4|UT Utah 1 4|CO Colorado 2 4|NE Nebraska 3 4|KS Kansas 4 4|AR Arkansas 5 4|TN Tennessee 6 4|VA Virginia 7 4|DC District of Columbia 8 4|DE Delaware 9 4|AZ Arizona 1 5|NM New Mexico 2 5|OK Oklahoma 3 5|LA Louisiana 4 5|MS Mississippi 5 5|AL Alabama 6 5|NC North Carolina 7 5|SC South Carolina 8 5|HI Hawaii 0 6|TX Texas 3 6|GA Georgia 7 6|FL Florida 7 7",
  ),
  europe: /* @__PURE__ */ read(
    "IS Iceland 0 0|NO Norway 4 0|SE Sweden 5 0|FI Finland 6 0|IE Ireland 1 1|GB=UK United Kingdom 2 1|DK Denmark 4 1|EE Estonia 6 1|NL Netherlands 3 2|DE Germany 4 2|PL Poland 5 2|LV Latvia 6 2|BE Belgium 2 3|LU Luxembourg 3 3|CZ Czechia 4 3|SK Slovakia 5 3|LT Lithuania 6 3|BY Belarus 7 3|FR France 2 4|CH Switzerland 3 4|AT Austria 4 4|HU Hungary 5 4|UA Ukraine 6 4|PT Portugal 0 5|ES Spain 1 5|IT Italy 3 5|SI Slovenia 4 5|HR Croatia 5 5|RO Romania 6 5|MD Moldova 7 5|BA Bosnia and Herzegovina 4 6|RS Serbia 5 6|BG Bulgaria 6 6|ME Montenegro 4 7|XK Kosovo 5 7|MK North Macedonia 6 7|TR Türkiye 7 7|MT Malta 3 8|AL Albania 5 8|GR Greece 6 8|CY Cyprus 8 8",
  ),
} as const;

export type TileLayoutName = keyof typeof tileLayouts;

/** Where a tile lies, in percent of the map. */
export interface TileBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface TileGrid {
  tiles: readonly TileBox[];
  /** How many tiles the map is wide, and high. */
  across: number;
  down: number;
  hexagon: boolean;
}

/** From one row of hexagons to the next, and how high one is, in widths of a tile. */
const PITCH = Math.sqrt(3) / 2;
const HIGH = 2 / Math.sqrt(3);

/** Lays the places out, without empty columns and rows at the edges. Hexagons touch along their sides. */
export function layTiles(places: readonly TilePlace[], hexagon: boolean): TileGrid {
  // A layout that is still on its way.
  if (places.length === 0) return { tiles: [], across: 0, down: 0, hexagon };
  const spots = places.map(({ column, row }) =>
    hexagon ? { x: column + (Math.abs(row) % 2) / 2, y: row * PITCH } : { x: column, y: row },
  );
  const high = hexagon ? HIGH : 1;
  const left = Math.min(...spots.map(({ x }) => x));
  const top = Math.min(...spots.map(({ y }) => y));
  const across = Math.max(...spots.map(({ x }) => x)) - left + 1;
  const down = Math.max(...spots.map(({ y }) => y)) - top + high;
  return {
    across,
    down,
    hexagon,
    tiles: spots.map(({ x, y }) => ({
      left: round(((x - left) / across) * 100),
      top: round(((y - top) / down) * 100),
      width: round(100 / across),
      height: round((high / down) * 100),
    })),
  };
}

/** The place in the list of the tile under a pointer, and null between them. */
export function tileUnder(
  { x, y, width, height }: Pick<ChartPointer, "x" | "y" | "width" | "height">,
  { tiles, hexagon }: TileGrid,
): number | null {
  const [across, down] = [(x / width) * 100, (y / height) * 100];
  const at = tiles.findIndex((tile) => {
    // From the middle, where 1 is an edge.
    const beside = Math.abs(((across - tile.left) / tile.width) * 2 - 1);
    const above = Math.abs(((down - tile.top) / tile.height) * 2 - 1);
    return beside <= 1 && above <= (hexagon ? 1 - beside / 2 : 1);
  });
  return at < 0 ? null : at;
}

const plain = (code: string) => code.trim().toUpperCase();

/**
 * Which row of the data belongs to each place: the first with its code, its short name or its name, in capitals or not.
 * `unknown` are the texts that belong to none, once each.
 */
export function matchTiles(
  places: readonly TilePlace[],
  codes: readonly string[],
): { rowOf: readonly (number | null)[]; unknown: readonly { code: string; row: number }[] } {
  // The code last, so that it wins over another place's short name.
  const known = new Map<string, number>();
  for (const key of ["name", "short", "id"] as const) {
    places.forEach((place, i) => {
      known.set(plain(place[key]), i);
    });
  }
  const rowOf: (number | null)[] = places.map(() => null);
  const unknown = new Map<string, { code: string; row: number }>();
  codes.forEach((code, row) => {
    const at = known.get(plain(code));
    if (at === undefined) {
      if (code && !unknown.has(code)) unknown.set(code, { code, row });
    } else rowOf[at] ??= row;
  });
  return { rowOf, unknown: [...unknown.values()] };
}
