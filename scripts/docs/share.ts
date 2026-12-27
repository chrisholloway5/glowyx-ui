/**
 * Draws the images that a link to a page shows in a chat or a feed, into apps/docs/public/share: the
 * piece's name, its sentence and its picture, on the site's cobalt. For the pieces that content/share.ts
 * names, once scripts/docs/pictures.ts has taken their pictures: a piece without one gets the site's.
 *   node scripts/docs/share.ts                   those that are missing or out of date
 *   node scripts/docs/share.ts button dialog     these, whether they are out of date or not
 *   node scripts/docs/share.ts --site            the site's own, scripts/docs/share/site.jpg: commit it
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import type { Page } from "@playwright/test";
import type { Item, PageItem } from "../../apps/docs/src/content/item.ts";
import { SHARES, sharedPieces, shareSize } from "../../apps/docs/src/content/share.ts";
import { loadItems, repo } from "../items/load.ts";
import { fontFace } from "../media/font.ts";
import { PICTURES, pictureFile, picturesOf } from "./pictures/shots.ts";

const publicFolder = join(repo, "apps", "docs", "public");
const folder = join(publicFolder, SHARES);
const note = "made.json";

/** What stands on an image. Without a picture there is nothing to draw. */
export interface Share {
  /** Above everything, as large as it fits. */
  name: string;
  sentence: string;
  /** At the bottom: the library's name, where that isn't the name above. */
  foot: string;
  /** A file of 640 by 400 pixels. */
  picture: string;
}

/** The look. The picture keeps its own size, so that it stays as sharp as it was taken. */
const css = `
:root{color-scheme:light;--primary:oklch(0.5 0.22 265);--primary-foreground:oklch(0.99 0.004 265)}
*{box-sizing:border-box;margin:0}
body{position:relative;width:${shareSize.width}px;height:${shareSize.height}px;overflow:hidden;
  background:var(--primary);color:var(--primary-foreground);font-family:Archivo;font-weight:500}
h1{position:absolute;left:56px;top:44px;font-size:100px;line-height:1;letter-spacing:-0.02em;
  font-weight:800;font-stretch:125%;white-space:nowrap}
p{position:absolute;left:60px;top:200px;width:404px;font-size:30px;line-height:1.33;text-wrap:pretty}
b{position:absolute;left:60px;bottom:48px;font-size:28px;line-height:1;font-weight:800;font-stretch:125%}
img{position:absolute;right:56px;bottom:-16px;width:640px;height:400px;border-radius:28px 28px 0 0}`;

/** Sets the words and the picture in, and makes them as large as they fit. Says what doesn't. */
async function drawOne(page: Page, { name, sentence, foot, picture }: Share): Promise<Buffer> {
  const src = `data:image/webp;base64,${readFileSync(picture).toString("base64")}`;
  const fits = await page.evaluate(
    async ([name, sentence, foot, src]) => {
      const part = <K extends "h1" | "p" | "b">(tag: K, text: string) =>
        Object.assign(document.createElement(tag), { textContent: text });
      const [heading, words, end, image] = [
        part("h1", name),
        part("p", sentence),
        part("b", foot),
        new Image(),
      ];
      image.src = src;
      document.body.replaceChildren(heading, words, end, image);
      await Promise.all([document.fonts.ready, image.decode()]);
      const size = Math.min(100, (100 * 1088) / heading.offsetWidth);
      heading.style.fontSize = `${size}px`;
      let step = 30;
      while (words.offsetHeight > 300 && step > 20) words.style.fontSize = `${--step}px`;
      return words.offsetHeight <= 300;
    },
    [name, sentence, foot, src] as const,
  );
  if (!fits) throw new Error(`the sentence of ${name} is too long for its share image`);
  return page.screenshot({ type: "png" });
}

/** Draws images, some at a time. No browser starts when there is nothing to draw. */
export async function drawShares(shares: ReadonlyMap<string, Share>): Promise<void> {
  if (shares.size === 0) return;
  const [{ chromium }, { default: sharp }] = await Promise.all([
    import("@playwright/test"),
    import("sharp"),
  ]);
  const browser = await chromium.launch({ args: ["--disable-lcd-text"] });
  try {
    const queue = [...shares];
    const work = async () => {
      const page = await browser.newPage({ viewport: shareSize });
      await page.setContent(`<!doctype html><style>${fontFace()}${css}</style>`);
      for (let next = queue.shift(); next; next = queue.shift()) {
        const [file, share] = next;
        const image = sharp(await drawOne(page, share));
        await image.jpeg({ quality: 82, mozjpeg: true, chromaSubsampling: "4:4:4" }).toFile(file);
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, cpus().length, shares.size) }, work));
  } finally {
    await browser.close();
  }
}

const shareOf = (item: PageItem, picture: string): Share => ({
  name: item.title,
  sentence: item.description,
  foot: "Glowyx UI",
  picture,
});

/** Another hash, another image. */
const hashOf = ({ picture, ...words }: Share) =>
  createHash("sha256")
    .update(css)
    .update(JSON.stringify(words))
    .update(readFileSync(picture))
    .digest("base64url")
    .slice(0, 16);

/** Brings the images of the pieces up to date, and removes those that no piece has any more. */
export async function writeShares(
  items: readonly Item[],
  {
    ids,
    out = folder,
    from = PICTURES,
    draw = drawShares,
  }: { ids?: readonly string[]; out?: string; from?: string; draw?: typeof drawShares } = {},
): Promise<{ written: number; removed: number }> {
  const made: Record<string, string> = existsSync(join(out, note))
    ? JSON.parse(readFileSync(join(out, note), "utf8"))
    : {};
  const now: Record<string, string> = {};
  const todo = new Map<string, Share>();
  for (const item of sharedPieces(items)) {
    const [shot] = picturesOf(item);
    const picture = shot && join(from, pictureFile(shot, "light"));
    if (!picture || !existsSync(picture)) continue;
    const share = shareOf(item, picture);
    const file = join(out, `${item.id}.jpg`);
    now[item.id] = hashOf(share);
    if (ids ? ids.includes(item.id) : made[item.id] !== now[item.id] || !existsSync(file))
      todo.set(file, share);
    else if (ids) now[item.id] = made[item.id] ?? "";
  }
  mkdirSync(out, { recursive: true });
  await draw(todo);
  const gone = readdirSync(out).filter(
    (name) => name.endsWith(".jpg") && !Object.hasOwn(now, name.slice(0, -4)),
  );
  for (const name of gone) rmSync(join(out, name));
  const lines = Object.entries(now).sort(([a], [b]) => (a < b ? -1 : 1));
  writeFileSync(join(out, note), `${JSON.stringify(Object.fromEntries(lines))}\n`);
  return { written: todo.size, removed: gone.length };
}

const siteShare: Share = {
  name: "Glowyx UI",
  sentence:
    "React components, charts, effects, templates and icons. Install the package or copy the source.",
  foot: "Free for non-commercial use",
  picture: join(PICTURES, "analytics-dashboard-1280-light.webp"),
};

async function main(): Promise<void> {
  const { positionals: ids, values } = parseArgs({
    allowPositionals: true,
    options: { site: { type: "boolean", default: false } },
  });
  const began = performance.now();
  if (values.site) {
    await drawShares(new Map([[join(import.meta.dirname, "share", "site.jpg"), siteShare]]));
    console.log("share images: the site's own is drawn, look at it and commit it");
    return;
  }
  const done = await writeShares(await loadItems(), ids.length > 0 ? { ids } : {});
  const seconds = ((performance.now() - began) / 1000).toFixed(1);
  console.log(`share images: ${done.written} drawn, ${done.removed} removed in ${seconds} s`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
