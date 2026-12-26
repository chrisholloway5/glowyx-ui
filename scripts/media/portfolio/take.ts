/**
 * Draws the pictures of the template Portfolio, the works of somebody who doesn't exist:
 * `node scripts/media/portfolio/take.ts`, or with the names of single ones, `low-water/wall`. By hand, not in
 * CI. Look at each before you commit it.
 *
 * Each is a page of HTML in one of the files beside this one, and goes to templates/portfolio/public/work/ in
 * three widths: wall-640.webp, wall-1120.webp, wall-1680.webp. What it is in and how high it is stands in
 * templates/portfolio/content/projects.ts, whose test finds a picture that is missing.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { openPackage, type Pinned } from "../../docs/fonts/package.ts";
import { repo } from "../../items/load.ts";
import { crossings } from "./crossings.ts";
import { desk } from "./desk.ts";
import { fiveEvenings } from "./five-evenings.ts";
import { type Scene, WIDTH } from "./kit.ts";
import { lowWater } from "./low-water.ts";
import { nightOven } from "./night-oven.ts";
import { nineWeathers } from "./nine-weathers.ts";
import { slowGarden } from "./slow-garden.ts";

const FOLDER = join(repo, "templates/portfolio/public/work");
const WIDTHS = [640, 1120, 1680];
/** The most that the widest file of one may weigh, in bytes. */
const MOST = 220_000;

const scenes: Record<string, () => Scene> = {
  ...lowWater,
  ...nineWeathers,
  ...slowGarden,
  ...crossings,
  ...nightOven,
  ...fiveEvenings,
  ...desk,
};

/** What the letters in the pictures are set in. All of them are free to use, also in print. */
const FONTS = [
  ["Archivo", "@fontsource-variable/archivo", "archivo-latin-standard-normal", "100 900", "normal"],
  ["Fraunces", "@fontsource-variable/fraunces", "fraunces-latin-full-normal", "100 900", "normal"],
  ["Fraunces", "@fontsource-variable/fraunces", "fraunces-latin-full-italic", "100 900", "italic"],
  ["Space Mono", "@fontsource/space-mono", "space-mono-latin-400-normal", "400", "normal"],
] as const;

async function fontFaces(): Promise<string> {
  const pinned: Record<string, Pinned> = JSON.parse(
    readFileSync(join(repo, "scripts/docs/font-files.json"), "utf8"),
  );
  const faces = FONTS.map(async ([family, name, file, weight, style]) => {
    const version = pinned[name];
    if (!version) throw new Error(`font-files.json has no ${name}`);
    const data = await openPackage(name, version)(`files/${file}.woff2`);
    const stretch = family === "Archivo" ? "font-stretch:62% 125%;" : "";
    return `@font-face{font-family:"${family}";font-weight:${weight};font-style:${style};${stretch}src:url(data:font/woff2;base64,${data.toString("base64")})}`;
  });
  return (await Promise.all(faces)).join("");
}

/** Makes what has `data-fit="620"` so wide, and with `data-tall` so many times higher than it would be. */
const fit = () => {
  for (const each of document.querySelectorAll<SVGGraphicsElement>("[data-fit]")) {
    const box = each.getBBox();
    const scale = Number(each.dataset.fit) / box.width;
    const [x = 0, y = 0] = (each.dataset.at ?? "0 0").split(" ").map(Number);
    const tall = scale * Number(each.dataset.tall ?? 1);
    each.setAttribute(
      "transform",
      `translate(${x} ${y}) scale(${scale} ${tall}) translate(${-box.x} 0)`,
    );
  }
};

const only = process.argv.slice(2);
const names = Object.keys(scenes).filter(
  (name) => only.length === 0 || only.some((each) => name.startsWith(each)),
);
if (names.length === 0) throw new Error(`name one of these: ${Object.keys(scenes).join(", ")}`);
const css = `${await fontFaces()}*{box-sizing:border-box;margin:0}body{position:relative;width:${WIDTH}px;overflow:hidden;font-variant-ligatures:common-ligatures}`;
const browser = await chromium.launch();
let sum = 0;
try {
  for (const name of names) {
    const { height, html } = (scenes[name] as () => Scene)();
    const page = await browser.newPage({ viewport: { width: WIDTH, height } });
    await page.setContent(
      `<!doctype html><style>${css}body{height:${height}px}</style><body>${html}</body>`,
    );
    await page.evaluate(() =>
      Promise.all([...document.fonts].map((font) => font.load())).then(() => undefined),
    );
    await page.evaluate(fit);
    const shot = await page.screenshot();
    await page.close();
    if (process.env.PNG) {
      const file = join(process.env.PNG, `${name.replace("/", "-")}.png`);
      writeFileSync(file, shot);
    }
    if (process.env.TRY) continue;
    for (const width of WIDTHS) {
      // Not AVIF, which weighs less: Edge shows it only from 121 on, and we support 111.
      const file = await sharp(shot)
        .resize({ width })
        .webp({ quality: 74, effort: 6, smartSubsample: true })
        .toBuffer();
      if (file.length > MOST)
        throw new Error(`${name}-${width}.webp would be ${file.length} bytes`);
      const path = join(FOLDER, `${name}-${width}.webp`);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, file);
      sum += file.length;
      if (width === WIDTH) console.log(`${name}: ${WIDTH} × ${height}, ${file.length} bytes`);
    }
  }
  console.log(`${sum} bytes in all`);
} finally {
  await browser.close();
}
