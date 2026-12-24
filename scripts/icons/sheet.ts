/**
 * Draws icons on a contact sheet, to be looked at: every style at 48, 24, 20 and 16 px, on light and
 * on dark. Run: `node scripts/icons/sheet.ts <ids or a category> <file.png>`. More icons than fit on
 * a page go on to `file-2.png`, `file-3.png` and so on. With `--large`, each icon is drawn at 12
 * times its size on the grid and the keylines, with the solid and duotone styles beside it.
 */
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { type Drawing, drawingIds, readDrawing } from "./drawing.ts";
import { type Art, art, markup, styles } from "./styles.ts";

/** Colours of the house: `foreground` on `background`, light and dark. */
const light = { paper: "#fbfcfe", ink: "#0d1119", quiet: "#6b7280", rule: "#e3e6ec" };
const dark = { paper: "#080b10", ink: "#f3f5f9", quiet: "#8b93a1", rule: "#20252e" };
type Theme = typeof light;

const ROW = 64;
const STYLE = 96;
const NAME = 132;
const PAGE = 14;
const HEAD = 24;

const text = (x: number, y: number, words: string, color: string, size = 11) =>
  `<text x="${x}" y="${y}" font-family="Segoe UI, Arial, sans-serif" font-size="${size}" fill="${color}">${words}</text>`;

/** An icon at a place, at a size: a whole number of pixels, as a browser would draw it. */
const placed = (drawn: Art, x: number, y: number, size: number, color: string) =>
  `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 24 24">${markup(drawn, color)}</svg>`;

/** Reads some drawings by id or by category; an id wins over a category of the same name. */
export function pick(names: readonly string[]): Drawing[] {
  const all = new Set(drawingIds());
  const picked = names.flatMap((name) => {
    if (all.has(name)) return [readDrawing(name)];
    // Files that others are writing at this moment may be broken: they aren't in the category yet.
    const members = [...all].map((id) => readDrawing(id)).filter((one) => one.category === name);
    if (members.length === 0) throw new Error(`"${name}" is neither a drawing nor a category`);
    return members;
  });
  for (const { id, problems } of picked) {
    for (const problem of problems) console.error(`${id}: ${problem}`);
  }
  return picked.filter((one) => one.shapes.length > 0);
}

function half(rows: readonly Map<string, Art>[], x: number, theme: Theme): string {
  let out = `<rect x="${x}" width="${STYLE * styles.length + 16}" height="${HEAD + ROW * rows.length}" fill="${theme.paper}"/>`;
  styles.forEach((style, column) => {
    const left = x + 8 + STYLE * column;
    out += text(left, 16, style, theme.quiet);
    rows.forEach((row, index) => {
      const drawn = row.get(style) as Art;
      const top = HEAD + ROW * index;
      out += placed(drawn, left, top + 8, 48, theme.ink);
      out += placed(drawn, left + 56, top + 2, 24, theme.ink);
      out += placed(drawn, left + 58, top + 26, 20, theme.ink);
      out += placed(drawn, left + 60, top + 46, 16, theme.ink);
    });
  });
  return out;
}

/** The contact sheet of some drawings, as SVG. */
export function sheet(drawings: readonly Drawing[]): string {
  const rows = drawings.map((one) => new Map(styles.map((style) => [style, art(one, style)])));
  const width = STYLE * styles.length + 16;
  const height = HEAD + ROW * rows.length;
  const names = drawings
    .map((one, index) => {
      const top = HEAD + ROW * index;
      return (
        `<path d="M0 ${top}.5H${NAME}" stroke="${light.rule}"/>` +
        text(8, top + 36, one.id, light.ink, one.id.length > 18 ? 10 : 12)
      );
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${NAME + width * 2}" height="${height}"><rect width="100%" height="100%" fill="${light.paper}"/>${names}${half(rows, NAME, light)}${half(rows, NAME + width, dark)}</svg>`;
}

const LARGE = 288;

/** Drawings at 12 times their size on the grid, as SVG. */
export function large(drawings: readonly Drawing[]): string {
  const cell = LARGE + 160;
  const columns = Math.min(3, drawings.length);
  const rows = Math.ceil(drawings.length / columns);
  let grid = "";
  // Each square is a pixel at 16 px; a line of the outline style fills one.
  for (let at = 0; at <= 24; at += 1.5) grid += `M${at} 0V24M0 ${at}H24`;
  const guides =
    `<path d="${grid}" stroke="${light.rule}" stroke-width=".06"/>` +
    `<g fill="none" stroke="#f0563b" stroke-width=".05" opacity=".7"><circle cx="12" cy="12" r="10.5"/><rect x="3" y="3" width="18" height="18"/><rect x="4.5" y="1.5" width="15" height="21"/><rect x="1.5" y="4.5" width="21" height="15"/></g>`;
  const cells = drawings.map((one, index) => {
    const x = (index % columns) * cell + 8;
    const y = Math.floor(index / columns) * (LARGE + 28);
    const outline = art(one, "outline");
    return (
      text(x, y + 16, one.id, light.ink, 12) +
      `<svg x="${x}" y="${y + 22}" width="${LARGE}" height="${LARGE}" viewBox="0 0 24 24">${guides}<g opacity=".82">${markup(outline, light.ink)}</g></svg>` +
      placed(art(one, "solid"), x + LARGE + 8, y + 22, 136, light.ink) +
      placed(art(one, "duotone"), x + LARGE + 8, y + 22 + 144, 136, light.ink)
    );
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${cell * columns}" height="${rows * (LARGE + 28)}"><rect width="100%" height="100%" fill="${light.paper}"/>${cells.join("")}</svg>`;
}

export async function save(picture: string, file: string): Promise<void> {
  mkdirSync(dirname(resolve(file)), { recursive: true });
  await sharp(Buffer.from(picture)).png({ compressionLevel: 6 }).toFile(file);
}

async function run(args: string[]): Promise<void> {
  const isLarge = args.includes("--large");
  const names = args.filter((arg) => !arg.startsWith("--"));
  const file = names.pop();
  if (!file?.endsWith(".png") || names.length === 0) {
    throw new Error("usage: node scripts/icons/sheet.ts <ids or a category> <file.png> [--large]");
  }
  const drawings = pick(names);
  const page = isLarge ? 9 : PAGE;
  for (let start = 0; start < drawings.length; start += page) {
    const number = start / page + 1;
    const to = number === 1 ? file : file.replace(/\.png$/, `-${number}.png`);
    const some = drawings.slice(start, start + page);
    await save(isLarge ? large(some) : sheet(some), to);
    console.log(to);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    await run(process.argv.slice(2));
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
