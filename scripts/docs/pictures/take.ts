/** Takes the pictures of a piece in the pieces' app (packages/ui/e2e/pieces), where any example stands alone. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Browser, Page } from "@playwright/test";
import sharp from "sharp";
import type { BlockItem, DrawnItem, PictureNotes } from "../../../apps/docs/src/content/item.ts";
import { pictureSizes } from "../../../apps/docs/src/site/picture-src.ts";
import type { Box, Drawn } from "../../../packages/ui/e2e/pieces/app/probes/picture.ts";
import { openPiece } from "../../../packages/ui/e2e/pieces/page.ts";
import { repo } from "../../items/load.ts";
import { cropInside, cropRound, widthFor } from "./crop.ts";
import { exampleOf, type Mode, modes, pictureFile, type Shot } from "./shots.ts";

const plate = pictureSizes.piece;

/** What a piece is laid out in: a window with room for a menu below it, and for the picture above it. */
const ROOMY = { width: 640, height: 1000 };
/** The sharpness that the closest crop needs. */
const SHARP = 2.5;
/** For what is as wide as its place: narrower windows, in which it comes out larger. */
const NARROWER = [400, 480];
/** For what covers the page, such as a dialog: the whole window is the picture. */
const PAGES = [440, 520, 600, 720, 880].map((width) => ({ width, height: (width * 5) / 8 }));

/** The site's font, which the pieces' app doesn't have. */
const fontCss = () => {
  const file = readFileSync(join(repo, "apps", "docs", "src", "fonts", "archivo.woff2"));
  return `@font-face{font-family:Archivo;font-weight:100 900;font-stretch:62% 125%;src:url(data:font/woff2;base64,${file.toString("base64")})}
:root{--font-sans:Archivo,ui-sans-serif,system-ui,sans-serif}
html body{font-family:var(--font-sans);-webkit-font-smoothing:antialiased}
main.piece-example{min-height:0;align-items:start;padding-block:200px 0}`;
};
let css: string | undefined;

/** A page for one piece, in the site's font. What a page says when it fails is thrown. */
async function open(
  browser: Browser,
  shown: { id: string; show: string },
  window: { width: number; height: number },
  scale: number,
): Promise<Page> {
  css ??= fontCss();
  const page = await browser.newPage({ viewport: window, deviceScaleFactor: scale });
  page.setDefaultTimeout(30_000);
  await page.addInitScript((css) => {
    document.addEventListener("DOMContentLoaded", () => {
      const style = document.createElement("style");
      style.textContent = css;
      document.head.append(style);
    });
  }, css);
  await openPiece(page, shown);
  await settle(page);
  return page;
}

const settle = (page: Page) => page.evaluate(() => window.probes.settle());
const drawn = (page: Page): Promise<Drawn> => page.evaluate(() => window.probes.drawn());

async function resize(page: Page, window: { width: number; height: number }): Promise<Drawn> {
  await page.setViewportSize(window);
  await settle(page);
  return drawn(page);
}

const round = (a: Box | undefined, b: Box | undefined): Box | undefined => {
  if (!a || !b) return a ?? b;
  const [x, y] = [Math.min(a.x, b.x), Math.min(a.y, b.y)];
  return {
    x,
    y,
    width: Math.max(a.x + a.width, b.x + b.width) - x,
    height: Math.max(a.y + a.height, b.y + b.height) - y,
  };
};

/** Lays the piece out so that it comes out as large as it can: what fills its place gets less of it. */
async function layOut(page: Page): Promise<void> {
  const { piece } = await drawn(page);
  if (!piece || piece.width < ROOMY.width - 80) return;
  let best = { width: ROOMY.width, needs: widthFor(piece) };
  for (const width of NARROWER) {
    const { piece: now, sideways } = await resize(page, { ...ROOMY, width });
    if (!now || sideways || now.width > width) continue;
    // Much higher than before: a row has broken in two.
    if (now.height > 1.4 * piece.height || widthFor(now) >= best.needs) continue;
    best = { width, needs: widthFor(now) };
  }
  await resize(page, { ...ROOMY, width: best.width });
}

/** Opens what the piece opens: what the entry says, else what the page finds by itself. */
async function act(page: Page, id: string, { press, hover, after }: PictureNotes): Promise<void> {
  const main = page.getByRole("main");
  if (hover) await main.getByText(hover).or(main.getByLabel(hover)).first().hover();
  else if (press) await main.getByRole("button", { name: press }).first().click();
  else if (press !== false) {
    const how = await page.evaluate((id) => window.probes.opener(id), id);
    const part = page.locator("[data-picture]");
    if (how === "hover") await part.hover();
    if (how === "press") await part.click();
    if (how === "menu") await part.click({ button: "right" });
    if (!how && !after) return;
  }
  // A tooltip waits a moment before it opens.
  await page.waitForTimeout(after ?? 700);
  await settle(page);
}

/** The crop for what can be seen now. For what covers the page it changes the window first. */
async function frame(page: Page, fills: boolean): Promise<Box> {
  const now = await drawn(page);
  if (now.popup && now.covered) {
    for (const window of PAGES) {
      const { long } = await resize(page, window);
      if (!long || window === PAGES.at(-1)) return { x: 0, y: 0, ...window };
    }
  }
  const box = round(now.piece, now.popup);
  if (!box) throw new Error("draws nothing");
  if (fills) return cropInside(box);
  return cropRound(box, page.viewportSize() ?? ROOMY);
}

const png = (page: Page, clip?: Box) =>
  page.screenshot({ ...(clip && { clip }), scale: "device", animations: "allow", caret: "hide" });

/** A window's picture, made as small as the site shows it. */
const small = (image: Buffer, { width, height }: { width: number; height: number }) =>
  sharp(image)
    .resize(width, height, { fit: "cover", position: "top" })
    .webp({ quality: 82, smartSubsample: true, effort: 5 })
    .toBuffer();

export type Pictures = Map<string, Buffer>;

async function takeModes(page: Page, take: (mode: Mode) => Promise<void>): Promise<void> {
  for (const mode of modes) {
    await page.evaluate((mode) => window.probes.setMode(mode === "dark" ? mode : ""), mode);
    await take(mode);
  }
}

/** The two pictures of a component, chart, effect or animated icon. */
export async function takePiece(browser: Browser, item: DrawnItem): Promise<Pictures> {
  const { id, picture = {} } = item;
  const page = await open(browser, { id, show: exampleOf(item) }, ROOMY, SHARP);
  try {
    const fills = item.category === "background-effects";
    if (fills) await resize(page, { ...ROOMY, width: 528 });
    else await layOut(page);
    // What an effect ends with is what it leaves on the page. One that never ends is on its way by then.
    const after = picture.after ?? (item.kind === "effect" ? 2000 : undefined);
    await act(page, id, { ...picture, ...(after !== undefined && { after }) });
    const clip = await frame(page, fills);
    const taken: Pictures = new Map();
    await takeModes(page, async (mode) => {
      taken.set(pictureFile({ id }, mode), await small(await png(page, clip), plate));
    });
    return taken;
  } finally {
    await page.close();
  }
}

/** The pictures of a template: its first window on a desktop, a tablet and a phone. */
export async function takeTemplate(
  browser: Browser,
  { id }: BlockItem,
  shots: readonly Shot[],
): Promise<Pictures> {
  const taken: Pictures = new Map();
  for (const shot of shots) {
    const width = shot.width ?? 1280;
    const size = pictureSizes[width];
    const window = { width, height: Math.round((width * size.height) / size.width) };
    // A page of its own for each: some templates look at the window once.
    const page = await open(browser, { id, show: "block" }, window, width === 360 ? 2 : 1);
    try {
      await page.waitForTimeout(600);
      await settle(page);
      await takeModes(page, async (mode) => {
        taken.set(pictureFile(shot, mode), await small(await png(page), size));
      });
    } finally {
      await page.close();
    }
  }
  return taken;
}
