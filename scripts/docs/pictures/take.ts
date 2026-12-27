/** Takes the pictures of a piece in the pieces' app (packages/ui/e2e/pieces), where any example stands alone. */
import type { Browser, Locator, Page } from "@playwright/test";
import sharp from "sharp";
import type { BlockItem, DrawnItem, PictureNotes } from "../../../apps/docs/src/content/item.ts";
import { addressIn } from "../../../apps/docs/src/content/live-address.ts";
import { pictureSizes } from "../../../apps/docs/src/site/picture-src.ts";
import type { Box } from "../../../packages/ui/e2e/pieces/app/probes/motion.ts";
import type { Drawn } from "../../../packages/ui/e2e/pieces/app/probes/picture.ts";
import { openPiece } from "../../../packages/ui/e2e/pieces/page.ts";
import { fontFace } from "../../media/font.ts";
import {
  cropInside,
  cropRound,
  farApart,
  roomBeside,
  SHAPE,
  staysWhole,
  widthFor,
} from "./crop.ts";
import { exampleOf, type Mode, modes, pictureFile, type Shot } from "./shots.ts";

const plate = pictureSizes.piece;

/** What a piece is laid out in: a window with room for a menu below it, and for the picture above it. */
const ROOMY = { width: 688, height: 1000 };
/** Below that window, for the shadow of what opens at its edge. */
const BELOW = 64;
/** The sharpness that the closest crop needs. */
const SHARP = 2.5;
/** A piece of this width takes the place it gets, up to the most that its example allows. */
const WIDE = 540;
/** For what is as wide as its place: narrower windows, in which it comes out larger. */
const NARROWER = [400, 480];
/** For a thin line of things or words, which would be tiny: it may break, and is shown closer. */
const THIN = { shape: 4, least: 400, widths: [320, 360, 400, 480] };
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

/** Stops what plays once as the page opens at a moment of its way, and holds it there. */
function holdAt(moment: number): void {
  document.addEventListener("animationstart", () => {
    for (const animation of document.getAnimations()) {
      // Whoever counts frames waits for an animation of their own to end (probes/calm.ts).
      if (!(animation instanceof CSSAnimation)) continue;
      if (animation.effect?.getComputedTiming().endTime === Number.POSITIVE_INFINITY) continue;
      animation.pause();
      animation.currentTime = moment;
    }
  });
}

/** Takes away the buttons that only stop what moves: in a picture nothing does. */
function hidePause(): void {
  for (const button of document.querySelectorAll<HTMLElement>("main button"))
    if (button.textContent?.trim() === "Pause motion") button.style.display = "none";
}

/** A page for one piece, in the site's font. What a page says when it fails is thrown. */
async function open(
  browser: Browser,
  shown: { id: string; show: string },
  window: { width: number; height: number },
  scale: number,
  during?: number,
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
  if (during !== undefined) await page.addInitScript(holdAt, during);
  await openPiece(page, shown);
  await page.evaluate(hidePause);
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
  if (!piece) return;
  // A way through pages stays on its line: broken in two it would look like a mistake.
  const ways = await page.evaluate(() => document.querySelector("main nav") !== null);
  const thin = !ways && piece.width > Math.max(THIN.least, THIN.shape * piece.height);
  if (!thin && piece.width < WIDE) return;
  let best = { width: ROOMY.width, needs: widthFor(piece) };
  for (const width of thin ? THIN.widths : NARROWER) {
    const { piece: now, sideways } = await resize(page, { ...ROOMY, width });
    if (!now || sideways || now.width > width) continue;
    if (!thin && !staysWhole(piece, now)) continue;
    if (widthFor(now) >= best.needs) continue;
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

/** Gives what is fixed to the edges of the window an edge of its own, with the ground going on behind it. */
async function makeRoom(page: Page): Promise<void> {
  const { width, height } = page.viewportSize() ?? ROOMY;
  const beside = roomBeside(width);
  await page.setViewportSize({ width: width + 2 * beside, height: height + BELOW });
  await page.evaluate(
    ([width, height, beside]) => {
      const style = { width, height, minHeight: 0, marginInline: beside };
      for (const [name, value] of Object.entries(style))
        document.body.style[name as keyof typeof style] = `${value}px`;
      // What is fixed inside something transformed is fixed to that.
      document.body.style.transform = "translate(0)";
    },
    [width, height, beside] as const,
  );
}

/**
 * What is pressed to open something: the button of that name, else whatever else has it and can be pressed.
 * A button that opens a list to search in says that it is a combobox.
 */
async function opener(page: Page, name: string): Promise<Locator> {
  const main = page.getByRole("main");
  const named = (
    ...roles: ("button" | "checkbox" | "combobox" | "link" | "menuitem" | "switch")[]
  ) =>
    roles
      .map((role) => main.getByRole(role, { name }))
      .reduce((all, more) => all.or(more))
      .first();
  const button = named("button", "combobox");
  return (await button.count()) > 0 ? button : named("menuitem", "checkbox", "switch", "link");
}

/** What can be typed into. */
const FIELDS =
  "input:not([type=checkbox], [type=radio], [type=hidden]), textarea, [contenteditable=true]";

/**
 * Opens what the piece opens: what the entry says, else what the page finds by itself. Says whether it
 * is open only as long as the pointer is there.
 */
async function act(page: Page, id: string, notes: PictureNotes, wait: number): Promise<boolean> {
  const { press, hover, type, after } = notes;
  const main = page.getByRole("main");
  let acted = true;
  let hovers = hover !== undefined;
  if (hover) {
    const named = main
      .getByText(hover)
      .or(main.getByLabel(hover))
      .or(main.getByAltText(hover))
      .or(main.getByRole("link", { name: hover }));
    await named.filter({ visible: true }).first().hover();
  } else if (press) await (await opener(page, press)).click();
  else if (type === undefined) {
    const find = (id: string) => window.probes.opener(id);
    const how = press === false ? undefined : await page.evaluate(find, id);
    const part = page.locator("[data-picture]");
    if (how === "hover") {
      await part.hover();
      hovers = true;
    }
    if (how === "press") await part.click();
    if (how === "menu") await part.click({ button: "right" });
    acted = how !== undefined;
  }
  if (type !== undefined) {
    const field = main.locator(FIELDS).filter({ visible: true }).first();
    await field.click();
    await field.pressSequentially(type);
  }
  // The pointer leaves again, or what opened under it looks touched.
  if (acted && !hovers) await page.mouse.move(0, 0);
  // Told when to look, look then: a moment later it may be over. A tooltip waits before it opens.
  await page.waitForTimeout(after ?? Math.max(wait, acted ? 700 : 0));
  if (after === undefined) await settle(page);
  return hovers;
}

/** Where the words on a background begin. */
const wordsOf = (page: Page) =>
  page.evaluate(() => document.querySelector("main :is(h1,h2,h3,p)")?.getBoundingClientRect().y);

/** Whether a crop shows more than the window has. */
function reachesOut(page: Page, { x, y, width, height }: Box): boolean {
  const window = page.viewportSize() ?? ROOMY;
  return x < 0 || y < 0 || x + width > window.width || y + height > window.height;
}

/** The crop for what can be seen now. For what covers the page it changes the window first. */
async function frame(
  page: Page,
  fills: boolean,
  notes: PictureNotes,
): Promise<{ crop: Box; popup: boolean }> {
  // What is over in a moment doesn't wait for anything to come to rest.
  const now = await (notes.after === undefined ? calm(page) : drawn(page));
  if (now.popup && now.covered) {
    for (const window of PAGES) {
      const { long } = await resize(page, window);
      if (!long || window === PAGES.at(-1))
        return { crop: { x: 0, y: 0, ...window }, popup: false };
    }
  }
  // A message in the corner of the window is all there is to show of it.
  const alone = now.piece && now.popup && farApart(now.piece, now.popup);
  const box = alone ? now.popup : round(now.piece, now.popup);
  if (!box) throw new Error("draws nothing");
  const crop = fills ? cropInside(box, await wordsOf(page)) : cropRound(box, notes);
  return { crop, popup: now.popup !== undefined };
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

/** Shows the page by day or by night. The system says the same, for a piece that asks it. */
async function setMode(page: Page, mode: Mode): Promise<void> {
  await page.emulateMedia({ colorScheme: mode });
  await page.evaluate((mode) => window.probes.setMode(mode === "dark" ? mode : ""), mode);
}

/** The two pictures of a component, chart, effect or animated icon. */
export async function takePiece(browser: Browser, item: DrawnItem): Promise<Pictures> {
  const { id, picture = {} } = item;
  const taken: Pictures = new Map();
  const fills = item.category === "background-effects" && !picture.whole;
  // What is over in a moment has to happen once for each mode.
  const times = picture.after === undefined ? [modes] : modes.map((mode) => [mode]);
  for (const once of times) {
    const window = { ...ROOMY, width: picture.window ?? ROOMY.width };
    const page = await open(browser, { id, show: exampleOf(item) }, window, SHARP, picture.during);
    try {
      if (once[0]) await setMode(page, once[0]);
      if (fills) await layOutBackground(page);
      else if (!picture.window) await layOut(page);
      if (picture.end) await scrollToEnd(page);
      // An effect is shown as it leaves the page. One that never ends is on its way by then.
      const wait = item.kind === "effect" ? 2000 : 0;
      const hovers = await act(page, id, picture, wait);
      let { crop, popup } = await frame(page, fills, picture);
      if (popup && picture.after === undefined && reachesOut(page, crop)) {
        await makeRoom(page);
        if (hovers) await act(page, id, picture, wait);
        ({ crop, popup } = await frame(page, fills, picture));
      }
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

/** What stands at the top of a page. */
const AT_THE_TOP = /^(?:announcements|site-headers)/;
/** Of the window. What leaves more of it free is only a strip. */
const STRIP = 0.3;

/** Alone in a window a strip would leave its picture empty below it: it goes to the middle, a footer to the end. */
async function place(page: Page, family = ""): Promise<void> {
  if (AT_THE_TOP.test(family)) return;
  await page.evaluate(
    ([least, share]) => {
      const root = document.getElementById("root");
      const free = innerHeight - (root?.getBoundingClientRect().height ?? innerHeight);
      if (root && free > least * innerHeight) root.style.paddingTop = `${free * share}px`;
    },
    [STRIP, family.startsWith("site-footers") ? 1 : 0.5] as const,
  );
}

/** The pictures of a section: its first window on a desktop, a tablet and a phone. */
export async function takeTemplate(
  browser: Browser,
  { id, family, picture }: BlockItem,
  shots: readonly Shot[],
): Promise<Pictures> {
  const taken: Pictures = new Map();
  for (const shot of shots) {
    const width = shot.width ?? 1280;
    const size = pictureSizes[width];
    const window = { width, height: Math.round((width * size.height) / size.width) };
    // A page of its own for each: some sections look at the window once.
    const page = await open(browser, { id, show: "block" }, window, width === 360 ? 2 : 1);
    try {
      await page.waitForTimeout(600);
      await settle(page);
      await place(page, family);
      if (picture) {
        // A section that is a dialog shows one button until that is pressed.
        const button = await opener(page, picture.press);
        // On a phone a header has its menus behind another button.
        if (width === 1280 || (await button.count()) > 0) await button.click();
        await page.mouse.move(0, 0);
        await page.waitForTimeout(700);
        await settle(page);
      }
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

/** The pictures of a whole template: the first window of each of its pages on a desktop, from the site that it is. */
export async function takeLive(
  browser: Browser,
  /** Where the site stands, with a slash at its end. */
  live: string,
  shots: readonly Shot[],
): Promise<Pictures> {
  const taken: Pictures = new Map();
  for (const shot of shots) {
    const size = pictureSizes[shot.width ?? 1280];
    const width = shot.width ?? 1280;
    const window = { width, height: Math.round((width * size.height) / size.width) };
    for (const mode of modes) {
      // With less motion nothing is on its way into the page any more.
      const page = await browser.newPage({ viewport: window, reducedMotion: "reduce" });
      try {
        // The key of ThemeProvider for whoever gives it none.
        await page.addInitScript((mode) => localStorage.setItem("theme", mode), mode);
        const { page: path = "/", query } = shot;
        const answer = await page.goto(addressIn(live, { path, query }), {
          waitUntil: "networkidle",
        });
        if (!answer?.ok()) throw new Error(`${path}: ${answer?.status()}`);
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
        await page.waitForTimeout(600);
        const image = await photograph(page, { x: 0, y: 0, ...window });
        taken.set(pictureFile(shot, mode), await small(image, size));
      } finally {
        await page.close();
      }
    }
  }
  return taken;
}
