import type { CDPSession, Page } from "@playwright/test";
import sharp from "sharp";
import type { CheckName, Kind } from "../../../../apps/docs/src/content/item.ts";
import { few } from "./app/probes/describe.ts";
import type { Box } from "./app/probes/index.ts";
import type { Shown } from "./list.ts";
import { openPiece, type PieceOptions } from "./page.ts";

const open = (page: Page, shown: Shown, options: PieceOptions = {}): Promise<void> =>
  (shown.open ?? openPiece)(page, shown, options);

/** Opens a page and waits until all that ends by itself has ended. */
async function openCalm(page: Page, shown: Shown, options: PieceOptions = {}): Promise<void> {
  await open(page, shown, options);
  await page.evaluate(() => window.probes.settle());
}

const calm = (page: Page) => page.emulateMedia({ reducedMotion: "reduce" });

/** A picture of the window or of a part of it: where it is, and its pixels with four numbers each. */
interface Picture extends Box {
  png: Buffer;
  data: Buffer;
}

async function read(png: Buffer, { x, y } = { x: 0, y: 0 }): Promise<Picture> {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { png, data, x, y, width: info.width, height: info.height };
}

const pixels = async (page: Page) => read(await page.screenshot({ scale: "css" }));

/**
 * A part of the window, straight from Chromium. On a page of five thousand elements Playwright's own
 * picture takes a quarter of a second, and this one a thirtieth. A caret has to be hidden beforehand.
 */
async function quickPixels(browser: CDPSession, clip: Box): Promise<Picture> {
  const { cssVisualViewport: view } = await browser.send("Page.getLayoutMetrics");
  const { data } = await browser.send("Page.captureScreenshot", {
    format: "png",
    optimizeForSpeed: true,
    clip: { ...clip, x: clip.x + view.pageX, y: clip.y + view.pageY, scale: 1 },
  });
  return read(Buffer.from(data, "base64"), clip);
}

/** Makes the window as tall as the page, so that a picture holds all of it, at the places the page says. */
async function wholePage(page: Page): Promise<void> {
  const { width, height: now } = page.viewportSize() ?? { width: 1280, height: 720 };
  // Again when the page has grown by that: what is below the window would be in no picture.
  for (let i = 0, tall = now; i < 3; i++) {
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    if (i > 0 && height <= tall) return;
    tall = Math.min(Math.max(height, 720), 12_000);
    await page.setViewportSize({ width, height: tall });
    await page.evaluate(() => window.probes.settle());
  }
}

const holds = (box: Box, x: number, y: number) =>
  x >= box.x - 1 && x < box.x + box.width + 1 && y >= box.y - 1 && y < box.y + box.height + 1;

interface Compared {
  /** Where to look. Default all of it. */
  box?: Box;
  /** Places that may change. */
  except?: readonly Box[];
  /** By how much a colour may differ, out of 255. */
  slack?: number;
  /** How many pixels have to differ to count. */
  least?: number;
}

/** The part in which two pictures of the same place differ, if they do. */
function changed(
  a: Picture,
  b: Picture,
  { box = a, except = [], slack = 12, least = 1 }: Compared = {},
): Box | undefined {
  if (a.width !== b.width || a.height !== b.height) return a;
  if (a.png.equals(b.png)) return undefined;
  const left = Math.max(0, Math.floor(box.x - a.x));
  const top = Math.max(0, Math.floor(box.y - a.y));
  const right = Math.min(a.width, Math.ceil(box.x - a.x + box.width));
  const bottom = Math.min(a.height, Math.ceil(box.y - a.y + box.height));
  let count = 0;
  let [x0, y0, x1, y1] = [right, bottom, left, top];
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const i = (y * a.width + x) * 4;
      const off = (c: number) => Math.abs((a.data[i + c] ?? 0) - (b.data[i + c] ?? 0)) > slack;
      if (!off(0) && !off(1) && !off(2)) continue;
      if (except.some((place) => holds(place, x + a.x, y + a.y))) continue;
      count++;
      [x0, y0, x1, y1] = [
        Math.min(x0, x),
        Math.min(y0, y),
        Math.max(x1, x + 1),
        Math.max(y1, y + 1),
      ];
    }
  }
  if (count < least) return undefined;
  return { x: x0 + a.x, y: y0 + a.y, width: x1 - x0, height: y1 - y0 };
}

/**
 * Everything drawn on the page, by its number, and whether hiding it changes the picture. With `only`
 * just these, each compared with a picture from a moment before and one from a moment after: the buttons
 * of a film that runs may go in the meantime, and then one of the two is no different. A dot that lies
 * under another one, or a line of an icon under a badge, shows by a few pixels at its edge: that is nothing
 * to lose, so of these it has to be more. What lies below the largest picture is in neither.
 */
async function drawn(
  page: Page,
  only?: ReadonlySet<number>,
): Promise<Map<number, { name: string; seen: boolean }>> {
  await wholePage(page);
  const groups = await page.evaluate(async () => {
    await window.probes.hide([]);
    return window.probes.graphics();
  });
  let all = await pixels(page);
  const back = async () => {
    await page.evaluate(() => window.probes.hide([]));
    return pixels(page);
  };
  const found = new Map<number, { name: string; seen: boolean }>();
  for (const whole of groups) {
    const group = only ? whole.filter(({ at }) => only.has(at)) : whole;
    if (group.length === 0) continue;
    if (only) all = await back();
    const ats = group.map(({ at }) => at);
    await page.evaluate((ats) => window.probes.hide(ats), ats);
    const without = await pixels(page);
    const others = only ? [all, await back()] : [all];
    for (const { at, name, box } of group) {
      if (box.y + box.height > all.height) continue;
      const least = only ? 16 : 1;
      const seen = others.every((other) => changed(other, without, { box, least }) !== undefined);
      found.set(at, { name, seen });
    }
  }
  return found;
}

/** The box with some room around it, in whole pixels, as far as the window shows it. */
function around(page: Page, { x, y, width, height }: Box, room: number): Box | undefined {
  const { width: most, height: deep } = page.viewportSize() ?? { width: 0, height: 0 };
  const [left, top] = [Math.max(0, Math.floor(x - room)), Math.max(0, Math.floor(y - room))];
  const right = Math.min(most, Math.ceil(x + width + room));
  const bottom = Math.min(deep, Math.ceil(y + height + room));
  if (right <= left || bottom <= top) return undefined;
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Where a page is made for more than its own column. */
const widths: Partial<Record<Kind, readonly number[]>> = {
  block: [320, 768, 1280],
  template: [320, 768, 1280, 1920],
};

/** A ring or a mark is more than a few pixels. */
const visible = { least: 10 };

/**
 * Goes through what takes focus, one of each kind, and compares what people see before and after: next
 * to it, and when nothing changes there, on the whole page, because a label or a thumb may show it
 * instead. Gives those that don't show it, and those without a name.
 */
async function focusFaults(page: Page): Promise<{ unseen: string[]; nameless: string[] }> {
  const unseen: string[] = [];
  const { kinds, nameless } = await page.evaluate(() => window.probes.focusStops());
  const browser = await page.context().newCDPSession(page);
  const all = { x: 0, y: 0, ...(page.viewportSize() ?? { width: 1280, height: 720 }) };
  for (const at of kinds) {
    const change = async (clip: Box) => {
      const before = await quickPixels(browser, clip);
      const is = await page.evaluate((at) => window.probes.enter(at), at);
      return { is, seen: changed(before, await quickPixels(browser, clip), visible) !== undefined };
    };
    const leave = () => page.evaluate((at) => window.probes.leave(at), at);
    const box = await leave();
    const near = box && around(page, box, 12);
    if (near && (await change(near)).seen) continue;
    await leave();
    const { is, seen } = await change(all);
    if (is && !seen) unseen.push(is);
  }
  await page.evaluate(() => window.probes.leave(-1));
  await browser.detach();
  return { unseen, nameless };
}

/**
 * Lets time pass on the page's own clock, which nobody has to wait for. In steps, because React answers
 * a timer only when the browser gets its turn, and the next timer is often set by the answer.
 */
async function pass(page: Page, ms: number): Promise<void> {
  for (let left = ms; left > 0; left -= 250) await page.clock.runFor(Math.min(left, 250));
}

/** What a piece says of two equal ids. Drawn twice at once, a page with an id of its own has two of them. */
const sameId = /^warning: Glowyx UI: two things on this page have the id /;

/**
 * What is checked of every page of a piece, by the names in content/item.ts, which say what each one
 * proves. A check gives a line for everything that is wrong. ("server" runs in Node: server.ts.)
 */
export const checks: Readonly<
  Record<Exclude<CheckName, "server">, (page: Page, shown: Shown) => Promise<string[]>>
> = {
  async console(page, shown) {
    const said: string[] = [];
    await page.clock.install();
    page.on("pageerror", (error) => said.push(`error: ${error.message}`));
    page.on("console", (message) => said.push(`${message.type()}: ${message.text()}`));
    await open(page, shown, {
      twice: true,
      onForeign: (url) => said.push(`asks for ${url}: put what an example needs into the example`),
    });
    // Some complaints come later.
    await pass(page, 5000);
    await page.evaluate(() => window.probes.settle());
    if (!said.some((line) => sameId.test(line))) return said;
    // Only what it says when it is there once is a fault of its own.
    const twice = said.splice(0).filter((line) => !sameId.test(line));
    await open(page, shown);
    await pass(page, 5000);
    return [...twice, ...said.filter((line) => sameId.test(line))];
  },

  async axe(page, shown) {
    await calm(page);
    await openCalm(page, shown);
    const problems = await page.evaluate(() => window.probes.axeProblems());
    // A template has the classes of its look beside the mode's.
    if (shown.kind === "template") await openCalm(page, shown, { mode: "dark" });
    else await page.evaluate(() => window.probes.setMode("dark"));
    const dark = await page.evaluate(() => window.probes.axeProblems());
    return [...problems, ...dark.map((problem) => `in dark mode, ${problem}`)];
  },

  async narrow(page, shown) {
    const problems: string[] = [];
    for (const width of widths[shown.kind] ?? [320]) {
      await page.setViewportSize({ width, height: 800 });
      await openCalm(page, shown);
      const found = await page.evaluate(() => [
        ...window.probes.sideways(),
        ...window.probes.cutOff(),
      ]);
      problems.push(...found.map((problem) => `at ${width}px, ${problem}`));
    }
    return problems;
  },

  async "large-text"(page, shown) {
    await page.setViewportSize({ width: 640, height: 800 });
    await openCalm(page, shown);
    return page.evaluate(() => window.probes.largeText());
  },

  async rtl(page, shown) {
    await page.setViewportSize({ width: 320, height: 800 });
    await openCalm(page, shown, { dir: "rtl" });
    return page.evaluate(() => [...window.probes.sideways(), ...window.probes.cutOff()]);
  },

  async focus(page, shown) {
    await calm(page);
    await page.clock.install();
    await open(page, shown);
    // What a page loads first has come by then.
    await pass(page, 5000);
    await page.evaluate(() => window.probes.settle());
    // Tells the browser that this is somebody with a keyboard.
    await page.keyboard.press("Shift");
    const { unseen, nameless } = await focusFaults(page);
    // Forced colours draw no shadows, and most rings are one.
    await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" });
    const forced = (await focusFaults(page)).unseen.filter((is) => !unseen.includes(is));
    return few([
      ...unseen.map((is) => `${is} doesn't show its focus`),
      ...forced.map((is) => `${is} doesn't show its focus in forced colours`),
      ...nameless.map((is) => `${is} takes focus and has no name`),
    ]);
  },

  /**
   * On a clock of its own the page gets ten seconds to come to rest, and is watched for ten more. What
   * may still change is a text, such as a countdown's, once a second at most and where it stands.
   */
  async "reduced-motion"(page, shown) {
    await calm(page);
    await page.clock.install({ time: "2026-01-05T09:00:00" });
    await page.clock.pauseAt("2026-01-05T10:00:00");
    await open(page, shown);
    await pass(page, 9000);
    await wholePage(page);
    await pass(page, 1000);
    await page.evaluate(() => window.probes.settle());
    const running = await page.evaluate(() => window.probes.running());
    if (running.length > 0) return running;
    await pixels(page); // The first one after a change of size smooths its letters differently.
    let before = await pixels(page);
    await page.evaluate(() => window.probes.watch());
    // Unevenly, so that what comes back to the same place is met on its way.
    for (const ms of [250, 500, 1250, 1500, 1750, 2250, 2500]) {
      await pass(page, ms);
      const { moved, words } = await page.evaluate(async () => {
        await window.probes.frames(2);
        return window.probes.look();
      });
      if (moved.length > 0) return moved;
      const after = await pixels(page);
      const place = changed(before, after, { slack: 2, except: words });
      if (place) {
        const is = await page.evaluate((place) => window.probes.whose(place), place);
        const { x, y, width, height } = place;
        return [`${is} moves or changes by itself, at ${x},${y} (${width} × ${height} px)`];
      }
      before = after;
    }
    return page.evaluate(() => window.probes.restless(15));
  },

  async "forced-colors"(page, shown) {
    await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" });
    await openCalm(page, shown);
    const gone = [...(await drawn(page))].filter(([, { seen }]) => !seen);
    if (gone.length === 0) return [];
    // What nobody sees with ordinary colours either hasn't vanished.
    await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "none" });
    await openCalm(page, shown);
    const ordinary = await drawn(page, new Set(gone.map(([at]) => at)));
    return gone
      .filter(([at]) => ordinary.get(at)?.seen)
      .map(([, { name }]) => `${name} can't be seen in forced colours`);
  },

  async wireframe(page, shown) {
    await calm(page);
    await openCalm(page, shown, { mode: "wireframe" });
    const problems = await page.evaluate(() => window.probes.axeProblems());
    await page.evaluate(() => window.probes.setMode("dark wireframe"));
    const dark = await page.evaluate(() => window.probes.axeProblems());
    return [...problems, ...dark.map((problem) => `in dark mode, ${problem}`)];
  },

  async marked(page, shown) {
    await open(page, shown, { styles: "prebuilt" });
    return page.evaluate(() => window.probes.strays());
  },
};
