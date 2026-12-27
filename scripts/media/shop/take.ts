/**
 * Draws the goods of the template Shop, for a shop that doesn't exist: `node scripts/media/shop/take.ts`, or with the
 * slugs of single ones, `kitchen-broom`. By hand, not in CI. Look at them before you commit: `--sheet <file.png>` puts
 * all of them on one picture.
 *
 * Each colour of an article gets three files in templates/shop/public/goods/: the thing alone, cut close, for the
 * boards; the same before its wall; and a part of it from near. A fourth one shows its measures.
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { join } from "node:path";
import sharp from "sharp";
import { repo } from "../../items/load.ts";
import { carry } from "./carry.ts";
import { dry } from "./dry.ts";
import { box, line, newDrawing, oval, paint } from "./kit.ts";
import { mend } from "./mend.ts";
import { type Drawing, sweep } from "./sweep.ts";
import { wash } from "./wash.ts";

/** What a drawing needs to know of an article. */
interface Article {
  slug: string;
  name: string;
  department: string;
  size: { width: number; height: number };
  options: readonly { name: string; values: readonly { value: string; color?: unknown }[] }[];
}

// The template writes "@/content/shop", as Next.js reads it.
const template = join(repo, "templates/shop");
registerHooks({
  resolve: (specifier, context, next) =>
    specifier.startsWith("@/") ||
    (specifier.startsWith("./") && context.parentURL?.includes("/templates/shop/"))
      ? next(
          specifier.startsWith("@/")
            ? new URL(`../../../templates/shop/${specifier.slice(2)}.ts`, import.meta.url).href
            : `${specifier}.ts`,
          context,
        )
      : next(specifier, context),
});
const { articles } = (await import(
  new URL("../../../templates/shop/content/goods.ts", import.meta.url).href
)) as { articles: readonly Article[] };
const { departments } = (await import(
  new URL("../../../templates/shop/content/shop.ts", import.meta.url).href
)) as { departments: readonly { id: string; wall: { day: string } }[] };

const drawings: Record<string, Drawing> = { ...sweep, ...wash, ...dry, ...carry, ...mend };
const FOLDER = join(template, "public/goods");

/** Which part one looks at from near: its middle, and how much of the height it takes. Of the thing, from 0 to 1. */
const near: Record<string, readonly [x: number, y: number, part: number]> = {
  "kitchen-broom": [0.5, 0.88, 0.24],
  "yard-broom": [0.5, 0.83, 0.32],
  "birch-besom": [0.5, 0.68, 0.32],
  "hand-brush": [0.62, 0.5, 1.5],
  dustpan: [0.42, 0.42, 0.62],
  "feather-duster": [0.5, 0.4, 0.55],
  "cobweb-brush": [0.5, 0.075, 0.17],
  "radiator-brush": [0.5, 0.62, 0.2],
  "carpet-beater": [0.5, 0.26, 0.5],
  "enamel-bucket": [0.36, 0.42, 0.55],
  "enamel-basin": [0.34, 0.4, 1.35],
  "enamel-jug": [0.36, 0.24, 0.55],
  "scrubbing-brush": [0.4, 0.5, 1.4],
  "dish-brush": [0.5, 0.78, 0.5],
  "nail-brush": [0.42, 0.5, 1.3],
  "bottle-brush": [0.5, 0.2, 0.42],
  "olive-soap": [0.42, 0.55, 0.9],
  "soap-flakes": [0.5, 0.62, 0.6],
  washboard: [0.35, 0.4, 0.5],
  "clothes-horse": [0.22, 0.2, 0.45],
  "clothes-pegs": [0.5, 0.52, 0.95],
  "peg-bag": [0.5, 0.36, 0.6],
  "washing-line": [0.72, 0.72, 0.55],
  "tea-towel": [0.28, 0.24, 0.52],
  "floor-cloths": [0.78, 0.5, 1.25],
  "laundry-basket": [0.24, 0.36, 0.85],
  "market-basket": [0.26, 0.56, 0.6],
  "log-basket": [0.5, 0.26, 0.6],
  "garden-trug": [0.76, 0.66, 0.85],
  "string-bag": [0.42, 0.5, 0.5],
  "canvas-bag": [0.66, 0.7, 0.55],
  "bottle-crate": [0.36, 0.42, 0.75],
  "jute-twine": [0.4, 0.42, 0.72],
  "darning-mushroom": [0.5, 0.26, 0.6],
  "needle-tin": [0.5, 0.55, 1.1],
  "beeswax-polish": [0.5, 0.6, 1.25],
  "household-scissors": [0.5, 0.42, 0.5],
  "shoe-box": [0.3, 0.26, 0.75],
  "weekly-round": [0.46, 0.4, 0.68],
};

/** What the drawing shows, for whoever opens the file by itself. */
let title = "";
const file = (viewBox: readonly number[], inside: string) => {
  const [, , width = 0, height = 0] = viewBox;
  // As large as a picture on a page is at most, for a browser that asks the file how large it is.
  const scale = 1000 / Math.max(width, height);
  const box = viewBox.map((each) => Math.round(each * 10) / 10).join(" ");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" width="${Math.round(width * scale)}" height="${Math.round(height * scale)}"><title>${title}</title>${inside}</svg>\n`;
};

const plank = paint("#c9995f");
const paper = paint("#f6f2e8");
const ink = "#27466e";

/** Before its wall, on a board, on a picture four wide and five high. */
function onWall(width: number, height: number, wall: string, thing: string) {
  const high = Math.max(height / 0.74, width / 0.8 / 0.78);
  const wide = high * 0.8;
  const floor = high * 0.88;
  const tones = paint(wall);
  const thick = high * 0.022;
  const [x, y] = [(wide - width) / 2, floor - height];
  return file(
    [0, 0, wide, high],
    [
      box(0, 0, wide, high, tones.base),
      oval(wide / 2 + width * 0.06, floor - high * 0.002, width * 0.56, high * 0.012, tones.deep, {
        opacity: 0.45,
      }),
      `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${thing}</g>`,
      box(0, floor, wide, thick * 0.55, plank.light),
      box(0, floor + thick * 0.55, wide, thick, plank.base),
      box(0, floor + thick * 1.55, wide, thick * 0.7, tones.shade),
    ].join(""),
  );
}

function fromNear(
  width: number,
  height: number,
  wall: string,
  thing: string,
  [x, y, part]: readonly [number, number, number],
) {
  const high = height * part;
  const wide = high * 0.8;
  const [left, top] = [x * width - wide / 2, y * height - high / 2];
  return file([left, top, wide, high], `${box(left, top, wide, high, paint(wall).light)}${thing}`);
}

/** A drawing with its measures, on squared paper: each square is ten centimetres, or one for small things. */
function measured(width: number, height: number, thing: string) {
  const high = Math.max(height / 0.7, width / 0.8 / 0.66);
  const wide = high * 0.8;
  const [x, y] = [
    (wide - width) / 2 + wide * 0.035,
    Math.max(high * 0.13, (high * 0.92 - height) / 2),
  ];
  const square = Math.max(width, height) > 400 ? 100 : Math.max(width, height) > 150 ? 50 : 10;
  const thin = high / 700;
  const size = high * 0.044;
  const rows = Array.from(
    { length: Math.ceil(high / square) + 1 },
    (_, index) =>
      `M0 ${(y + height - (index - Math.ceil((high - y - height) / square)) * square).toFixed(1)}H${wide.toFixed(1)}`,
  );
  const columns = Array.from(
    { length: Math.ceil(wide / square) + 2 },
    (_, index) =>
      `M${(x + (index - Math.ceil(x / square)) * square).toFixed(1)} 0V${high.toFixed(1)}`,
  );
  const below = y + height + high * 0.045;
  const beside = x - wide * 0.07;
  const tick = high * 0.014;
  const words = (tx: number, ty: number, text: string, turn = 0) =>
    `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" font-family="ui-monospace,'Source Code Pro',Menlo,Consolas,monospace" font-size="${size.toFixed(1)}" font-weight="600" text-anchor="middle" fill="${ink}"${turn ? ` transform="rotate(${turn} ${tx.toFixed(1)} ${ty.toFixed(1)})"` : ""}>${text}</text>`;
  const cm = (value: number) => `${Math.round(value) / 10} cm`;
  return file(
    [0, 0, wide, high],
    [
      box(0, 0, wide, high, paper.base),
      line([...rows, ...columns].join(""), "#a5c0d8", thin, { opacity: 0.75 }),
      `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${thing}</g>`,
      line(
        `M${x} ${below}H${x + width}M${x} ${below - tick}V${below + tick}M${x + width} ${below - tick}V${below + tick}M${beside} ${y}V${y + height}M${beside - tick} ${y}H${beside + tick}M${beside - tick} ${y + height}H${beside + tick}`,
        ink,
        thin * 2.4,
      ),
      words(x + width / 2, below + size * 1.35, cm(width)),
      words(beside - size * 0.55, y + height / 2, cm(height), -90),
    ].join(""),
  );
}

const names = process.argv.slice(2);
const sheetAt = names.indexOf("--sheet");
const sheet = sheetAt >= 0 ? names.splice(sheetAt, 2)[1] : undefined;
const all = names.length === 0;
if (all) rmSync(FOLDER, { recursive: true, force: true });
mkdirSync(FOLDER, { recursive: true });

const shown: string[] = [];
for (const { slug, name: called, size, options, department } of articles) {
  if (!all && !names.includes(slug)) continue;
  const draw = drawings[slug];
  const part = near[slug];
  if (!draw || !part) throw new Error(`${slug} has no drawing`);
  const [width, height] = [size.width * 10, size.height * 10];
  const wall = departments.find(({ id }) => id === department)?.wall.day ?? "#dddddd";
  const values = options.find(({ name }) => name === "Colour")?.values ?? [
    { value: "", color: "#dcae76" },
  ];
  for (const [index, { value, color }] of values.entries()) {
    title = value ? `${called}, ${value}` : called;
    const thing = () => {
      newDrawing();
      return draw(String(color));
    };
    const name = value ? `${slug}-${value.toLowerCase()}` : slug;
    const cut = file([0, 0, width, height], thing());
    writeFileSync(join(FOLDER, `${name}.svg`), cut);
    writeFileSync(join(FOLDER, `${name}-wall.svg`), onWall(width, height, wall, thing()));
    writeFileSync(join(FOLDER, `${name}-near.svg`), fromNear(width, height, wall, thing(), part));
    if (index === 0)
      writeFileSync(join(FOLDER, `${slug}-measures.svg`), measured(width, height, thing()));
    if (sheet)
      for (const each of [
        `${name}-wall`,
        `${name}-near`,
        ...(index === 0 ? [`${slug}-measures`] : []),
      ])
        shown.push(join(FOLDER, `${each}.svg`));
  }
}
console.log(`${readdirSync(FOLDER).length} files in ${FOLDER}`);

if (sheet) {
  const columns = 16;
  const parts = await Promise.all(
    shown.map(async (svg, index) => ({
      input: await sharp(svg).resize(160, 200).png().toBuffer(),
      left: (index % columns) * 168,
      top: Math.floor(index / columns) * 208,
    })),
  );
  await sharp({
    create: {
      width: columns * 168,
      height: Math.ceil(shown.length / columns) * 208,
      channels: 3,
      background: "white",
    },
  })
    .composite(parts)
    .png()
    .toFile(sheet);
}
