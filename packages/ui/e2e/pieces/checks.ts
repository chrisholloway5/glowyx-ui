import type { Page } from "@playwright/test";
import sharp from "sharp";
import type { CheckName } from "../../../../apps/docs/src/content/item.ts";
import type { Shown } from "./list.ts";
import { openPiece, type PieceOptions } from "./page.ts";

/** Opens a page and waits until all that ends by itself has ended. */
async function openCalm(page: Page, shown: Shown, options: PieceOptions = {}): Promise<void> {
  await openPiece(page, shown, options);
  await page.evaluate(() => window.probes.settle());
}

const calm = (page: Page) => page.emulateMedia({ reducedMotion: "reduce" });

/** The pixels of what the window shows, four numbers each. */
async function pixels(page: Page) {
  const png = await page.screenshot({ scale: "css" });
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

/** Makes the window as tall as the page, so that a picture holds all of it, at the places the page says. */
async function wholePage(page: Page): Promise<void> {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const { width } = page.viewportSize() ?? { width: 1280 };
  await page.setViewportSize({ width, height: Math.min(Math.max(height, 720), 12_000) });
  await page.evaluate(() => window.probes.settle());
}

type Picture = Awaited<ReturnType<typeof pixels>>;
type Box = { x: number; y: number; width: number; height: number };

/** Whether any colour in a box differs between two pictures by more than `slack`, out of 255. */
function differ(a: Picture, b: Picture, box: Box, slack = 12): boolean {
  if (a.width !== b.width || a.height !== b.height) return true;
  const [left, top] = [Math.max(0, Math.floor(box.x)), Math.max(0, Math.floor(box.y))];
  const right = Math.min(a.width, b.width, Math.ceil(box.x + box.width));
  const bottom = Math.min(a.height, b.height, Math.ceil(box.y + box.height));
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const [i, j] = [(y * a.width + x) * 4, (y * b.width + x) * 4];
      for (let c = 0; c < 3; c++) {
        if (Math.abs((a.data[i + c] ?? 0) - (b.data[j + c] ?? 0)) > slack) return true;
      }
    }
  }
  return false;
}

/** Everything drawn on the page, by its number, and whether hiding it changes the picture. */
async function drawn(page: Page): Promise<Map<number, { name: string; seen: boolean }>> {
  await wholePage(page);
  const groups = await page.evaluate(async () => {
    await window.probes.hide([]);
    return window.probes.graphics();
  });
  const all = await pixels(page);
  const found = new Map<number, { name: string; seen: boolean }>();
  for (const group of groups) {
    const ats = group.map(({ at }) => at);
    await page.evaluate((ats) => window.probes.hide(ats), ats);
    const without = await pixels(page);
    for (const { at, name, box } of group) found.set(at, { name, seen: differ(all, without, box) });
  }
  return found;
}

/**
 * What is checked of every page of a piece, by the names in content/item.ts, which say what each one
 * proves. A check gives a line for everything that is wrong. ("server" runs in Node: server.ts.)
 */
export const checks: Readonly<
  Record<Exclude<CheckName, "server">, (page: Page, shown: Shown) => Promise<string[]>>
> = {
  async console(page, shown) {
    const said: string[] = [];
    page.on("pageerror", (error) => said.push(`error: ${error.message}`));
    page.on("console", (message) => said.push(`${message.type()}: ${message.text()}`));
    await openPiece(page, shown, {
      twice: true,
      onForeign: (url) => said.push(`asks for ${url}: put what an example needs into the example`),
    });
    await page.evaluate(() => window.probes.settle());
    return said;
  },

  async axe(page, shown) {
    await calm(page);
    await openCalm(page, shown);
    const problems = await page.evaluate(() => window.probes.axeProblems());
    await page.evaluate(() => window.probes.setMode("dark"));
    const dark = await page.evaluate(() => window.probes.axeProblems());
    return [...problems, ...dark.map((problem) => `in dark mode, ${problem}`)];
  },

  async narrow(page, shown) {
    const problems: string[] = [];
    for (const width of shown.kind === "block" ? [320, 768, 1280] : [320]) {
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
    await openCalm(page, shown);
    // Tells the browser that this is somebody with a keyboard.
    await page.keyboard.press("Shift");
    return page.evaluate(() => window.probes.focusProblems());
  },

  async "reduced-motion"(page, shown) {
    await calm(page);
    await openCalm(page, shown);
    const endless = await page.evaluate(() => window.probes.endless());
    if (endless.length > 0) return endless;
    await wholePage(page);
    // What script draws has no animation to find, so look at the page twice.
    await pixels(page); // The first one after a change of size smooths its letters differently.
    const before = await pixels(page);
    await page.waitForTimeout(400);
    const after = await pixels(page);
    const all = { x: 0, y: 0, width: before.width, height: before.height };
    return differ(before, after, all, 2)
      ? ["the picture changes though nobody touches the page"]
      : [];
  },

  async "forced-colors"(page, shown) {
    await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" });
    await openCalm(page, shown);
    const gone = [...(await drawn(page))].filter(([, { seen }]) => !seen);
    if (gone.length === 0) return [];
    // What nobody sees with ordinary colours either hasn't vanished.
    await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "none" });
    await openCalm(page, shown);
    const ordinary = await drawn(page);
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
    await openPiece(page, shown, { styles: "prebuilt" });
    return page.evaluate(() => window.probes.strays());
  },
};
