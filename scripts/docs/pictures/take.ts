/** Takes the pictures of a piece in the pieces' app (packages/ui/e2e/pieces), where any example stands alone. */
import type { Browser, Page } from "@playwright/test";
import sharp from "sharp";
import type { BlockItem, DrawnItem, PictureNotes } from "../../../apps/docs/src/content/item.ts";
import { pictureSizes } from "../../../apps/docs/src/site/picture-src.ts";
import type { Box, Drawn } from "../../../packages/ui/e2e/pieces/app/probes/picture.ts";
import { openPiece } from "../../../packages/ui/e2e/pieces/page.ts";
import { fontFace } from "../../media/font.ts";
import { cropInside, cropRound, farApart, SHAPE, widthFor } from "./crop.ts";
import { exampleOf, type Mode, modes, pictureFile, type Shot } from "./shots.ts";

const plate = pictureSizes.piece;

/** What a piece is laid out in: a window with room for a menu below it, and for the picture above it. */
const ROOMY = { width: 688, height: 1000 };
/** The sharpness that the closest crop needs. */
const SHARP = 2.5;
/** A piece of this width takes the place it gets, up to the most that its example allows. */
const WIDE = 540;
/** For what is as wide as its place: narrower windows, in which it comes out larger. */
const NARROWER = [400, 480];
/** For a background, whose words have to fit in as well. */
const BACKGROUNDS = [528, 640, 752, 880];
/** For what covers the page, such as a dialog: the whole window is the picture. */
const PAGES = [440, 520, 600, 720, 880].map((width) => ({ width, height: (width * 5) / 8 }));

/** The site's font, which the pieces' app doesn't have. */
const fontCss = () => `${fontFace()}
:root{--font-sans:Archivo,ui-sans-serif,system-ui,sans-serif}
html body{font-family:var(--font-sans);-webkit-font-smoothing:antialiased}
main.piece-example{min-height:0;align-items:start;padding-block:200px 0}`;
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
  return calm(page);
}

/** Where everything is once it stays there: a chart draws itself again a moment after its place has changed. */
async function calm(page: Page): Promise<Drawn> {
  await settle(page);
  let before = await drawn(page);
  for (let tries = 0; tries < 10; tries++) {
    await page.waitForTimeout(80);
    const now = await drawn(page);
    if (JSON.stringify(now) === JSON.stringify(before)) return now;
    before = now;
  }
  return before;
}

const scrollToEnd = (page: Page) =>
  page.evaluate(() => {
    for (const el of document.querySelectorAll("main *")) el.scrollTop = el.scrollHeight;
  });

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
  const { piece } = await calm(page);
  if (!piece || piece.width < WIDE) return;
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

/** Lays a background out so that it has the shape of the picture, or as nearly as it comes to it. */
async function layOutBackground(page: Page): Promise<void> {
  for (const width of BACKGROUNDS) {
    const { piece } = await resize(page, { ...ROOMY, width });
    if (piece && piece.width / piece.height >= SHAPE * 0.97) return;
  }
}

/** Opens what the piece opens: what the entry says, else what the page finds by itself. */
async function act(page: Page, id: string, notes: PictureNotes, wait: number): Promise<void> {
  const { press, hover, after } = notes;
  const main = page.getByRole("main");
  let acted = true;
  if (hover) {
    const named = main
      .getByText(hover)
      .or(main.getByLabel(hover))
      .or(main.getByRole("link", { name: hover }));
    await named.filter({ visible: true }).first().hover();
  } else if (press) await main.getByRole("button", { name: press }).first().click();
  else {
    const find = (id: string) => window.probes.opener(id);
    const how = press === false ? undefined : await page.evaluate(find, id);
    const part = page.locator("[data-picture]");
    if (how === "hover") await part.hover();
    if (how === "press") await part.click();
    if (how === "menu") await part.click({ button: "right" });
    acted = how !== undefined;
  }
  // Told when to look, look then: a moment later it may be over.
  if (after !== undefined) return page.waitForTimeout(after);
  // A tooltip waits a moment before it opens.
  await page.waitForTimeout(Math.max(wait, acted ? 700 : 0));
  await settle(page);
}

/** Where the words on a background begin. */
const wordsOf = (page: Page) =>
  page.evaluate(() => document.querySelector("main :is(h1,h2,h3,p)")?.getBoundingClientRect().y);

/** The crop for what can be seen now. For what covers the page it changes the window first. */
async function frame(page: Page, fills: boolean, { end, after }: PictureNotes): Promise<Box> {
  // What is over in a moment doesn't wait for anything to come to rest.
  const now = await (after === undefined ? calm(page) : drawn(page));
  if (now.popup && now.covered) {
    for (const window of PAGES) {
      const { long } = await resize(page, window);
      if (!long || window === PAGES.at(-1)) return { x: 0, y: 0, ...window };
    }
  }
  // A message in the corner of the window is all there is to show of it.
  const alone = now.piece && now.popup && farApart(now.piece, now.popup);
  const box = alone ? now.popup : round(now.piece, now.popup);
  if (!box) throw new Error("draws nothing");
  return fills ? cropInside(box, await wordsOf(page)) : cropRound(box, end);
}

/** Photographs a crop. Where it is larger than the window, the page's ground goes on. */
async function photograph(page: Page, crop: Box): Promise<Buffer> {
  const window = page.viewportSize() ?? ROOMY;
  const [left, top] = [Math.max(0, crop.x), Math.max(0, crop.y)];
  const clip = {
    x: left,
    y: top,
    width: Math.min(window.width, crop.x + crop.width) - left,
    height: Math.min(window.height, crop.y + crop.height) - top,
  };
  const png = await page.screenshot({ clip, scale: "device", animations: "allow", caret: "hide" });
  const scale = await page.evaluate(() => devicePixelRatio);
  const over = (length: number) => Math.max(0, Math.round(length * scale));
  const around = {
    left: over(left - crop.x),
    top: over(top - crop.y),
    right: over(crop.x + crop.width - window.width),
    bottom: over(crop.y + crop.height - window.height),
  };
  if (Object.values(around).every((length) => length === 0)) return png;
  const [r = 0, g = 0, b = 0] = await sharp(png)
    .extract({ left: 0, top: 0, width: 1, height: 1 })
    .removeAlpha()
    .raw()
    .toBuffer();
  return sharp(png)
    .extend({ ...around, background: { r, g, b } })
    .png()
    .toBuffer();
}

/** A window's picture, made as small as the site shows it. */
const small = (image: Buffer, { width, height }: { width: number; height: number }) =>
  sharp(image)
    .resize(width, height, { fit: "cover", position: "top" })
    .webp({ quality: 82, smartSubsample: true, effort: 5 })
    .toBuffer();

export type Pictures = Map<string, Buffer>;

const setMode = (page: Page, mode: Mode) =>
  page.evaluate((mode) => window.probes.setMode(mode === "dark" ? mode : ""), mode);

/** The two pictures of a component, chart, effect or animated icon. */
export async function takePiece(browser: Browser, item: DrawnItem): Promise<Pictures> {
  const { id, picture = {} } = item;
  const taken: Pictures = new Map();
  const fills = item.category === "background-effects";
  // What is over in a moment has to happen once for each mode.
  const times = picture.after === undefined ? [modes] : modes.map((mode) => [mode]);
  for (const once of times) {
    const page = await open(browser, { id, show: exampleOf(item) }, ROOMY, SHARP);
    try {
      if (once[0]) await setMode(page, once[0]);
      await (fills ? layOutBackground(page) : layOut(page));
      if (picture.end) await scrollToEnd(page);
      // An effect is shown as it leaves the page. One that never ends is on its way by then.
      await act(page, id, picture, item.kind === "effect" ? 2000 : 0);
      const crop = await frame(page, fills, picture);
      for (const mode of once) {
        if (mode !== once[0]) await setMode(page, mode);
        taken.set(pictureFile({ id }, mode), await small(await photograph(page, crop), plate));
      }
    } finally {
      await page.close();
    }
  }
  return taken;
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
      for (const mode of modes) {
        await setMode(page, mode);
        const image = await photograph(page, { x: 0, y: 0, ...window });
        taken.set(pictureFile(shot, mode), await small(image, size));
      }
    } finally {
      await page.close();
    }
  }
  return taken;
}
