import { type GeoPlace, type GeoView, projection } from "./geo-projection.js";

/**
 * The land of the world without Antarctica, one bit for each cell of a grid on the Equal Earth map: rows of `columns`
 * cells and one more, every second row half a cell to the right, `north` rows above the equator's. It says where land
 * is and nothing about countries. Written by scripts/land-dots/write.ts from Natural Earth's public-domain coastlines.
 */
export const worldDots = {
  columns: 222,
  north: 61,
  // biome-ignore format: one text
  bits: "AAAAAAAAAAAA+P///wAAAAAACAAAAAAAAAAAAAAAAAAAAAAAi+b4/38AAAAAAOADAAAAAAAAAAAAAAAAAAAAOKAewP8fAAAAGID/AwAAAAAAAAAAAAAAAAAAAP47f8D/DwAAAAz7///zAwAAAAAAAAAAAADA//j9mH/w/wEA+AGg//////8/AAAAAAAAAABg8P////948B8AAP6v/////////wAAAAAAAAAAeP////8PP/yBB8D/+P////////8AAAAAAAAAAAD/////DQ8+gAPg+///////////AAAAAAAAAADw////HzABDwAAfP7/////////fwAAAAAAAAAA/P///wc4AAYAAH7/////////Pz4AAAAAAAAAAB7w//8BXwAAAAA//////////xABAAAAAAAAAAAO8P//AX8AAAAGHP///////3+AAwAAAAAAAAAAAPz//8E/AAAAg+b///////8fwAEAAAAAAAAAAAD8///zPwAAwIP4////////H8ABAAAAAAAAAAAA/v///R8AALDx///////////AAAAAAAAAAAAAAP////4fAADQ/f//////////gAAAAAAAAAAAAMD/////BQAAIP//////////vwAAAAAAAAAAAADA////HwYAAMD//////////78AAAAAAAAAAAAA4P///4cDAAD4//////////8fAAAAAAAAAAAAAPD///8HAAAA8P//f///////HwAAAAAAAAAAAAD8////BwAAAPz/t8///////wcAAAAAAAAAAAAA////vwAAAAB8+YPv///////HAAAAAAAAAAAAwP///wcAAADwh/2A5///////cQAAAAAAAAAAAOD///8DAAAA8IP5jMf/////fwAAAAAAAAAAAAD4//9/AAAAAHyI7f/z/////x8IAAAAAAAAAAAA/P//PwAAAAB+gOT/8/////8aCAAAAAAAAAAAAP7//wcAAAAAHzDy//j///9/DAQAAAAAAAAAAAD///8DAAAAAMYD8P/9/////xgGAAAAAAAAAACA////AAAAAAD8AYD//////z/MAwAAAAAAAAAAgP//fwAAAACA/wGA//////8/4AAAAAAAAAAAAMD//w8AAAAA8P8A4P//////PxgAAAAAAAAAAADA//8HAAAAAPj/MfD//////z8IAAAAAAAAAAAA0P//AAAAAAD+//3///////8fAAAAAAAAAAAAAPD/5wAAAAAA/v//////////HwAAAAAAAAAAAADwPyAAAAAAgP/////9/////w8AAAAAAAAAAAAA9A8wAAAAAOD////++f////8HAAAAAAAAAAAAAPoDCAAAAAD4//9///D/////AQAAAAAAAAAAAAD9AQAAAAAA/P//f//p/////wEAAAAAAAAAAACAfgAAAAAAAP///7//Bv7//38BAAAAAAAAAAAAAH4AAAAAAID///+//w/+//8/AQAAAAAAAAAAAAAfgAEAAADg////3/8H////BwAAAAAAAAAAAAAAHwYBAAAA8P///9//A/3nfwEAAAAAAAAAAAAAwIeBAAAAAPj////n/wD/4R8AAAAAAAAAAAAAAMDHAAYAAAD4////538Af+BPAAAAAAAAAAAAAADgPxAAAAAA/v////MfgB/wBxgAAAAAAAAAAAAAwB8AAAAAAP7////zB4AP+AcYAAAAAAAAAAAAAEA/AAAAAID/////+QHAA/AHBAAAAAAAAAAAAAAAPwAAAADA/////30A4AHwBwAAAAAAAAAAAAAAAA8AAAAA4P////8PAPAA+AMBAAAAAAAAAAAAAAAOAAAAAPD/////AQBwAPwBAAAAAAAAAAAAAAAAAwUAAAD4/////wgAOADyAAIAAAAAAAAAAAAAAMMvAAAA8P////8PABgAMIAAAAAAAAAAAAAAAID1PwAAAPj/////AwAEgAhAAAAAAAAAAAAAAAAA/T8AAAD8/////wEAGIAAwAAAAAAAAAAAAAAAAP4fAAAA/v////8AAARAAGAAAAAAAAAAAAAAAAD+HwAAAPz///9/AAAEQAAhAAAAAAAAAAAAAACA/38AAAB+/P//HwAAAGTAAAAAAAAAAAAAAAAAgP9/AAAAAPD//w8AAAA0YAAAAAAAAAAAAAAAAOD/PwAAAAD4//8DAAAAHhwAAAAAAAAAAAAAAADw/x8AAAAA/P//AQAAAB4eAAAAAAAAAAAAAAAA/P8PAAAAAP7/PwAAAADH7wAAAAAAAAAAAAAAAP7/DwAAAAD//x8AAAAAwwcAAAAAAAAAAAAAAID//x8AAADA//8HAAAAgOEZDAAAAAAAAAAAAACA//8fAAAAwP//AwAAAIDzDGQAAAAAAAAAAAAA4P//fwAAAOD//wAAAADAeUN+AAAAAAAAAAAAAPD//38AAADg/38AAAAAwAAD/gAAAAAAAAAAAAD4//9/AAAA8P8fAAAAACBAAHwEAAAAAAAAAAAA+P//fwAAAPD/HwAAAABgAAB8AQAAAAAAAAAAAPz//z8AAAD4/wcAAAAA4AEAPwAAAAAAAAAAAAD8//8fAAAA+P8HAAAAAIATgDcAAAAAAAAAAAAA/v//BwAAAP7/AQAAAAAAIAAYAAAAAAAAAAAAAP7//wMAAAD+/wEAAAAAAAAAAAAAAAAAAAAAAAD///8AAACA//8AAAAAAAAAAAAAAAAAAAAAAAAA//9/AAAAgP9/AAAAAAAAwCMAAAAAAAAAAAAAwP//HwAAAOD/PwwAAAAAAPAIAAAAAAAAAAAAAMD//x8AAADw/x8GAAAAAAB+HAAAAAAAAAAAAADA//8PAAAA/P+PAQAAAADAPwYAAAAAAAAAAAAAgP//BwAAAPz/4wEAAAAA4D8HAAAAAAAAAAAAAMD//wEAAAD/f3gAAAAAAPj/AQAQAAAAAAAAAADA//8BAAAA/z84AAAAAAD+/wEAAAAAAAAAAAAA4P9/AAAAgP8PDgAAAADA//8AAAAAAAAAAAAAAOD/PwAAAID/Dw4AAAAA8P//AAAAAAAAAAAAAAD4/w8AAADg/4MDAAAAAP7/PwAAAAAAAAAAAAAA+P8DAAAA4P/DAQAAAAD//z8AAAAAAAAAAAAAAP5/AAAAAPD/YAAAAADA//8fAAAAAAAAAAAAAAD+PwAAAAD4PyAAAAAA4P//HwAAAAAAAAAAAACA/x8AAAAA/A8AAAAAAPD//wcAAAAAAAAAAAAAgP8PAAAAAP4PAAAAAAD4//8DAAAAAAAAAAAAAOD/BwAAAAD/AwAAAAAA/v//AAAAAAAAAAAAAADg/wMAAAAA/wAAAAAAAP7/fwAAAAAAAAAAAAAA8P8AAAAAgD8AAAAAAID//x8AAAAAAAAAAAAAAPB/AAAAAIAfAAAAAADAP/8PAAAAAAAAAAAAAAD8HwAAAADgBwAAAAAA8IP/AQAAAAAAAAAAAAAA/A8AAAAAYAAAAAAAADCA/wAAAAAAAAAAAAAAAP8BAAAAAAAAAAAAAAAAgB8ABAAAAAAAAAAAAAD/AQAAAAAAAAAAAAAAAMAPAAAAAAAAAAAAAADAfwAAAAAAAAAAAAAAAADgAQABAAAAAAAAAAAAwB8AAAAAAAAAAAAAAAAAAADAAAAAAAAAAAAAAOAHAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAADwAQAAAAAAAAAAAAAAAAAYAAYAAAAAAAAAAAAA+AEAAAAAAAAAAAAAAAAAAsAAAAAAAAAAAAAAAPgAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAAAAA8AAAAAAAAAAAAAAAAAAAABgAAAAAAAAAAAAAAPgAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAB8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAAAAAAAAAAAAAA==",
} as const;

export interface LandDotsNear extends GeoPlace {
  /** In kilometres. */
  radius: number;
}

export interface LandDotsOptions {
  /** How close the dots stand: about 1,900 for the world, or 6,500. A map of a part of it is always "fine". Default "coarse". */
  density?: "coarse" | "fine" | undefined;
  /** Default "circle". Hexagons fit together, but their path is some twenty times as long. */
  dot?: "circle" | "square" | "hexagon" | undefined;
  /** Dots near one of these places are left out of `land` and drawn as `near`, for a colour of their own. */
  near?: readonly LandDotsNear[] | undefined;
}

/** What to spread on one `path`. Its colour is the text's: `className="text-muted-foreground/30"`. */
export interface LandDotsPath {
  d: string;
  fill: "none" | "currentColor";
  stroke?: "currentColor" | undefined;
  strokeWidth?: number | undefined;
  strokeLinecap?: "round" | "square" | undefined;
  strokeDasharray?: string | undefined;
}

export interface LandDots {
  land: LandDotsPath;
  near: LandDotsPath;
  /** How many dots there are in all. */
  count: number;
  /** From one dot to the next, in units of the view. */
  gap: number;
}

const RAD = Math.PI / 180;
const ROW = Math.sqrt(3) / 2;
const DEGREE_KM = 111.195;
/** How much further apart the dots of "coarse" are. */
const COARSE = 1.85;

const write = (n: number, places = 1000) => Math.round(n * places) / places;

/** Square units of a view for each square radian of land, in the middle of the map. */
function areaScale(view: GeoView): number {
  const middle = view.invert({ x: view.width / 2, y: view.height / 2 });
  const latitude = Math.min(80, Math.max(-80, middle?.latitude ?? 0));
  const longitude = view.center;
  const at = (lon: number, lat: number) =>
    view.project({ longitude: longitude + lon, latitude: latitude + lat }) as {
      x: number;
      y: number;
    };
  const wide = at(0.05, 0).x - at(-0.05, 0).x;
  const high = at(0, -0.05).y - at(0, 0.05).y;
  return (wide * high) / ((0.1 * RAD) ** 2 * Math.cos(latitude * RAD));
}

let known:
  | { grid: GeoView; middle: { x: number; y: number }; scale: number; bits: string }
  | undefined;

/** The grid of `worldDots` as a map whose unit is one cell. */
function world() {
  if (!known) {
    const grid = projection("equal-earth", { center: 0 }).fit("world", {
      width: worldDots.columns,
    });
    const middle = grid.project({ longitude: 0, latitude: 0 }) as { x: number; y: number };
    known = { grid, middle, scale: areaScale(grid), bits: atob(worldDots.bits) };
  }
  return known;
}

/** Whether the cell nearest to a point of the grid is land. */
function isLand(x: number, y: number, bits: string): boolean {
  const row = Math.round(y / ROW);
  const column = Math.round(x - (row & 1) / 2) + worldDots.columns / 2;
  if (column < 0 || column > worldDots.columns || row < -worldDots.north) return false;
  const index = (row + worldDots.north) * (worldDots.columns + 1) + column;
  return ((bits.charCodeAt(index >> 3) >> (index & 7)) & 1) === 1;
}

/** The middle of a dot and six places around it, in shares of the gap between two dots. */
const looks = [
  [0, 0],
  [0.3, 0],
  [-0.3, 0],
  [0.15, 0.26],
  [-0.15, 0.26],
  [0.15, -0.26],
  [-0.15, -0.26],
] as const;

function kilometres(a: GeoPlace, b: GeoPlace): number {
  const cos =
    Math.sin(a.latitude * RAD) * Math.sin(b.latitude * RAD) +
    Math.cos(a.latitude * RAD) *
      Math.cos(b.latitude * RAD) *
      Math.cos((a.longitude - b.longitude) * RAD);
  return (Math.acos(Math.min(1, Math.max(-1, cos))) / RAD) * DEGREE_KM;
}

/** Collects the dots of one colour, row by row. */
function pen(dot: "circle" | "square" | "hexagon", gap: number) {
  let d = "";
  let start = 0;
  let last = Number.NaN;
  let row = 0;
  const r = gap * 0.46;
  const side = write(r * ROW, 100);
  const half = write(r / 2, 100);
  const hexagon = `l${side} ${half}v${write(half * 2, 100)}l${-side} ${half} ${-side} ${-half}v${write(-half * 2, 100)}z`;
  const end = () => {
    // One line for dots in a row. The dashes, which have no length, are the dots.
    if (!Number.isNaN(last) && dot !== "hexagon") d += `h${write(last - start + gap * 0.1)}`;
  };
  return {
    add(x: number, y: number) {
      const joined = y === row && Math.abs(x - last - gap) < gap * 0.01;
      if (!joined) {
        end();
        start = x;
        row = y;
        d += `M${write(x)} ${write(dot === "hexagon" ? y - 2 * half : y)}`;
      } else if (dot === "hexagon") d += `m${write(gap)} 0`;
      if (dot === "hexagon") d += hexagon;
      last = x;
    },
    path(): LandDotsPath {
      end();
      last = Number.NaN;
      if (dot === "hexagon") return { d, fill: "currentColor" };
      return {
        d,
        fill: "none",
        stroke: "currentColor",
        strokeWidth: write(gap * (dot === "circle" ? 0.6 : 0.54)),
        strokeLinecap: dot === "circle" ? "round" : "square",
        // With more digits: over a hundred dots, a thousandth each adds up to a dot.
        strokeDasharray: `0 ${write(gap, 1e6)}`,
      };
    },
  };
}

/**
 * The land under a view as dots at equal distances, all in one path:
 * `<path {...dotsPath(projection().fit("world", { width: 800 })).land} />`. It fills the box of the view, whatever the
 * projection and the area. The dots are 1.4° apart at the closest, so below some 20° use the shapes of the land instead.
 * On a "plane" there is no land.
 */
export function dotsPath(view: GeoView, options: LandDotsOptions = {}): LandDots {
  const { dot = "circle", near = [] } = options;
  const { grid, middle, scale, bits } = world();
  const plane = view.name === "plane";
  let ratio = options.density === "fine" ? 1 : COARSE;
  const fine = plane ? 1 : Math.sqrt(areaScale(view) / scale);
  if ((view.width * view.height) / (fine * ratio) ** 2 < 2500) ratio = 1;
  const gap = fine * ratio;
  // Squares stand in columns, the others between those of the row above.
  const aligned = dot === "square";
  const high = gap * (aligned ? Math.sqrt(ROW) : ROW);
  const wide = aligned ? high : gap;
  const land = pen(dot, wide);
  const lit = pen(dot, wide);
  let count = 0;
  const origin = view.project({ longitude: view.center, latitude: 0 });
  if (plane || !origin) return { land: land.path(), near: lit.path(), count, gap: wide };
  // A dot is drawn whole or not at all.
  const edge = wide * (dot === "hexagon" ? 0.46 : 0.3);
  const top = Math.ceil((edge - origin.y) / high);
  const bottom = Math.floor((view.height - edge - origin.y) / high);
  for (let row = top; row <= bottom; row++) {
    const y = origin.y + row * high;
    const left = origin.x + (aligned || row % 2 === 0 ? 0 : wide / 2);
    const first = Math.ceil((edge - left) / wide);
    const last = Math.floor((view.width - edge - left) / wide);
    for (let column = first; column <= last; column++) {
      const x = left + column * wide;
      const place = view.invert({ x, y });
      const cell = place && grid.project(place);
      if (!cell) continue;
      let votes = 0;
      for (const [across, down] of looks) {
        if (isLand(cell.x - middle.x + across * ratio, cell.y - middle.y + down * ratio, bits))
          votes++;
      }
      // Fewer than half, or a coarse map would lose Japan and New Zealand.
      if (votes < 3) continue;
      count++;
      const by = near.some((spot) => kilometres(spot, place) <= spot.radius) ? lit : land;
      by.add(x, y);
    }
  }
  return { land: land.path(), near: lit.path(), count, gap: wide };
}
