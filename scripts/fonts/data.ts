/** The data at the end of packages/ui/src/lib/font-list.ts and font-fallbacks.ts, made from the fonts' entries. */
import { createRequire } from "node:module";
import { join } from "node:path";
import type { FontItem, Item } from "../../apps/docs/src/content/item.ts";
import type { FontMetrics } from "../../packages/ui/src/lib/font-fallbacks.ts";
import type { FontEntry, FontPairing } from "../../packages/ui/src/lib/font-list.ts";

type Family = FontItem & { about: NonNullable<FontItem["about"]> };

const order = ["sans", "serif", "slab", "mono", "display", "handwriting"] as const;

/** All hundreds between the ends of the axis `wght`, or the weights that have files. */
function weightsOf({ font, about }: Family): number[] {
  if (font.weights) return font.weights.map(Number);
  const axis = about.axes?.find(({ tag }) => tag === "wght");
  if (!axis) throw new Error(`${font.family} has neither weights nor an axis wght`);
  const first = Math.ceil(axis.min / 100);
  return Array.from(
    { length: Math.floor(axis.max / 100) - first + 1 },
    (_, i) => (first + i) * 100,
  );
}

/** The fonts that aren't pairings, by class and then by name. */
function families(items: readonly Item[]): Family[] {
  return items
    .flatMap((item) => (item.kind === "font" && item.about ? [{ ...item, about: item.about }] : []))
    .sort(
      (a, b) =>
        order.indexOf(a.about.class) - order.indexOf(b.about.class) ||
        (a.font.family < b.font.family ? -1 : 1),
    );
}

export function fontEntries(items: readonly Item[]): FontEntry[] {
  return families(items).map((item) => {
    const { font, about } = item;
    return {
      id: item.id,
      family: font.family,
      class: about.class,
      scripts: about.scripts,
      variable: !font.weights,
      weights: weightsOf(item),
      italic: about.italic ?? false,
      ...(about.axes && { axes: about.axes }),
      licence: font.licence,
      package: font.dependency,
      suits: about.suits,
      pairing: about.goesWith,
    };
  });
}

export function pairingEntries(items: readonly Item[]): FontPairing[] {
  return items.flatMap((item): FontPairing[] => {
    if (item.kind !== "font" || !item.pairing) return [];
    const { heading, body, mono, arabic, script } = item.pairing;
    const suits = item.notes?.map(({ text }) => / It suits (.+)\.$/.exec(text)?.[1]).find(Boolean);
    if (!suits) throw new Error(`${item.id}: none of its notes ends in "It suits …."`);
    const title = item.title.replace(/ Pairing$/, "");
    const others = { ...(arabic && { arabic }), ...(script && { script }) };
    return [{ id: item.id, title, heading, body, mono, ...others, suits }];
  });
}

interface Measured {
  familyName: string;
  ascent: number;
  descent: number;
  lineGap: number;
  unitsPerEm: number;
  xWidthAvg: number;
  variants: Record<string, { xWidthAvg: number } | undefined>;
}

/** The numbers of Google's font files, from the list that Next.js brings for the same purpose. */
export function googleMetrics(): ReadonlyMap<string, Measured> {
  const docs = createRequire(join(import.meta.dirname, "..", "..", "apps", "docs", "package.json"));
  const all: Record<string, Measured> = docs("next/dist/server/capsize-font-metrics.json");
  return new Map(Object.values(all).map((each) => [each.familyName, each]));
}

/**
 * The fonts that the list doesn't have yet, read in the same way with @capsizecss/unpack from the files of
 * their @fontsource packages, weights 400 and 700. Also those whose files there aren't the ones that
 * the list was made from: they have another optical size, or a newer drawing.
 */
const measured: readonly [
  family: string,
  ...numbers: [ascent: number, descent: number, lineGap: number, unitsPerEm: number, width: number],
  bold?: number,
][] = [
  ["Atkinson Hyperlegible Mono", 984, -316, 0, 1000, 632, 632],
  ["Atkinson Hyperlegible Next", 984, -316, 0, 1000, 444, 478],
  ["Bad Script", 2710, -1327, 0, 2048, 743],
  ["Big Shoulders", 1971, -429, 0, 2000, 673, 785],
  ["Cal Sans", 2000, -600, 0, 2000, 947, 1009],
  ["Cascadia Code", 1900, -480, 0, 2048, 1200, 1200],
  ["Chiron Hei HK", 970, -210, 0, 1000, 463, 492],
  ["Chiron Sung HK", 970, -210, 0, 1000, 458],
  ["Estedad", 1025, -500, 0, 1000, 466, 476],
  ["Google Sans Code", 1932, -572, 0, 2000, 1200, 1200],
  ["Google Sans Flex", 1932, -572, 0, 2000, 903, 983],
  ["Hind Mysuru", 989, -725, 0, 1000, 429, 455],
  ["Huninn", 940, -180, 0, 1000, 473],
  ["Indie Flower", 994, -500, 0, 1024, 421],
  ["Intel One Mono", 1090, -290, 0, 1000, 614, 614],
  ["Libertinus Serif", 894, -246, 0, 1000, 413, 457],
  ["Lilex", 999, -301, 0, 1000, 600, 600],
  ["LINE Seed JP", 932, -168, 0, 1000, 516, 549],
  ["LXGW Marker Gothic", 982, -198, 0, 1000, 478],
  ["Menbere", 1229, -338, 0, 1000, 491, 517],
  ["Merriweather", 984, -273, 0, 1000, 485, 499],
  ["Mozilla Text", 945, -255, 0, 1000, 494, 494],
  ["Nanum Gothic", 844, -156, 0, 1000, 500],
  ["Nanum Myeongjo", 819, -205, 256, 1024, 500],
  ["Nanum Pen Script", 800, -200, 250, 1000, 500],
  ["National Park", 1030, -300, 0, 1000, 445, 483],
  ["Parkinsans", 1050, -350, 0, 1000, 505, 518],
  ["Piazzolla", 1110, -310, 0, 1000, 420, 431],
  ["Playpen Sans", 1170, -340, 0, 1000, 491, 517],
  ["Poiret One", 962, -208, 0, 1000, 412],
  ["Red Hat Display", 1018, -305, 0, 1000, 442, 464],
  ["Reenie Beanie", 750, -250, 0, 1000, 350],
  ["Roboto Serif", 927, -244, 0, 1000, 487, 513],
  ["Saira Stencil", 1135, -439, 0, 1000, 462, 475],
  ["Special Gothic Expanded One", 1005, -295, 0, 1000, 590],
  ["Special Gothic", 1005, -295, 0, 1000, 423, 453],
  ["STIX Two Math", 762, -238, 250, 1000, 426],
  ["TikTok Sans", 1000, -300, 0, 1000, 427, 459],
];

/** How far the letters of a weight may be from those of its neighbour, before the stand-in needs a size of its own. */
const apart = 0.05;

/**
 * The weights whose letters are much wider or narrower than those of the next weight towards 400 or 700,
 * which stand for them otherwise. In Syne, a line in 800 is nearly half as long again as in 700. Without 100
 * and 200, in which hardly anybody sets a text: Inter and many others would need a rule more for them.
 */
function widthsOf(
  weights: readonly number[],
  { xWidthAvg: regular, variants }: Measured,
): Record<number, number> | undefined {
  const bold = variants[700]?.xWidthAvg;
  if (!bold) return;
  const widths: Record<number, number> = {};
  for (const [first, ...outwards] of [
    [regular, 500],
    [regular, 300],
    [bold, 600],
    [bold, 800, 900],
  ] as const) {
    let last: number = first;
    for (const weight of outwards) {
      const width = weights.includes(weight) ? variants[weight]?.xWidthAvg : undefined;
      if (!width || Math.abs(width / last - 1) <= apart) continue;
      widths[weight] = width;
      last = width;
    }
  }
  return Object.keys(widths).length > 0 ? widths : undefined;
}

/** Scripts whose fonts have no stand-in: their local fonts are other ones on every system. */
const none = ["Simplified Chinese", "Traditional Chinese", "Japanese", "Korean", "Maths"];

export function fallbackEntries(items: readonly Item[]): Record<string, FontMetrics> {
  const google = googleMetrics();
  const entries = families(items).map((item): [string, FontMetrics] => {
    const { id, font, about } = item;
    const { family, fallback, dependency } = font;
    const own = measured.find(([name]) => name === family);
    const known = google.get(family);
    if (!own && !known) {
      throw new Error(
        `Nobody has measured ${family}: add it to scripts/fonts/data.ts, which says how it is done.`,
      );
    }
    const [, ascent, descent, lineGap, unitsPerEm, width, bold] = own ?? [
      family,
      known?.ascent ?? 0,
      known?.descent ?? 0,
      known?.lineGap ?? 0,
      known?.unitsPerEm ?? 0,
      known?.xWidthAvg ?? 0,
      known?.variants[700]?.xWidthAvg,
    ];
    const script = about.scripts[0];
    const widths = own || !known ? undefined : widthsOf(weightsOf(item), known);
    const has = !font.weights || font.weights.includes("700");
    return [
      id,
      {
        family: dependency.startsWith("@fontsource-variable/") ? `${family} Variable` : family,
        class: /monospace$/.test(fallback)
          ? "mono"
          : /\b(?<!-)(serif|math)$/.test(fallback)
            ? "serif"
            : "sans",
        ascent,
        descent,
        lineGap,
        unitsPerEm,
        ...(script === "Latin" && {
          averageWidth: width,
          ...(has && bold && { boldWidth: bold, ...(widths && { widths }) }),
        }),
        ...(none.includes(script) && { standIn: false }),
      },
    ];
  });
  return Object.fromEntries(entries);
}

/** The text after the line "Written by …" of each file, one font to a line. */
export function dataOf(items: readonly Item[]): Record<"font-list" | "font-fallbacks", string> {
  const key = (name: string) => (/^([a-z]\w*|\d+)$/i.test(name) ? name : JSON.stringify(name));
  const code = (value: unknown): string => {
    if (Array.isArray(value)) return `[${value.map(code).join(", ")}]`;
    if (typeof value !== "object" || value === null) return JSON.stringify(value);
    return `{ ${Object.entries(value)
      .map(([name, each]) => `${key(name)}: ${code(each)}`)
      .join(", ")} }`;
  };
  const list = (name: string, type: string, rows: readonly unknown[]) =>
    `// biome-ignore format: one to a line, so that a change shows as one.\nexport const ${name}: readonly ${type}[] = [\n${rows
      .map((row) => `  ${code(row)},\n`)
      .join("")}];\n`;
  const metrics = Object.entries(fallbackEntries(items)).map(
    ([id, each]) => `  ${JSON.stringify(id)}: ${code(each)},\n`,
  );
  return {
    "font-list": `
/** Every font of the library, by class and then by name. */
${list("fontList", "FontEntry", fontEntries(items))}
/** The fonts that go together, by name. */
${list("fontPairings", "FontPairing", pairingEntries(items))}`,
    "font-fallbacks": `
/** The metrics of every font in Font List, by its id. */
// biome-ignore format: one to a line, so that a change shows as one.
export const fontFallbacks: Readonly<Record<string, FontMetrics>> = {
${metrics.join("")}};
`,
  };
}
