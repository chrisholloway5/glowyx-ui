import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/fit-text.fixture");
const everywhere = { tag: "@engines" };

const repo = join(import.meta.dirname, "../../../..");
const archivo = readFileSync(join(repo, "apps/docs/src/fonts/archivo.woff2")).toString("base64");
/** The font of our site, for a test that a system's own fonts would pass on Linux whatever we do. */
const webFont = `@font-face{font-family:Archivo;font-weight:100 900;src:url(data:font/woff2;base64,${archivo})}body{font-family:Archivo!important}`;

/** What each line of a Fit Text takes of the place it has, as it is drawn. */
const lines = (page: Page, id: string) =>
  page
    .getByTestId(id)
    .locator("[data-slot=fit-text-line]")
    .evaluateAll((all) =>
      all.map((line) => {
        const range = document.createRange();
        range.selectNodeContents(line);
        const text = range.getBoundingClientRect();
        const place = (line.parentElement as HTMLElement).getBoundingClientRect();
        return {
          part: text.width / place.width,
          width: text.width,
          height: (line as HTMLElement).offsetHeight,
        };
      }),
    );

/** As a browser without `text-fit` sees the page: the script and the size it writes are all there is. */
async function withoutTextFit(page: Page, host = "") {
  await page.addInitScript(() => {
    const { supports } = CSS;
    CSS.supports = (...args: string[]) =>
      !args.join().includes("text-fit") && supports.apply(CSS, args as [string]);
  });
  await page.goto("about:blank");
  await open(page, {
    host: `${host}[data-slot=fit-text-line]{text-fit:none!important;font-size:var(--glowyx-fit-text-size)!important}`,
  });
}

for (const [name, start] of [
  ["by itself", (page: Page, host?: string) => open(page, { host })],
  ["with the script", withoutTextFit],
] as const) {
  test.describe(name, () => {
    test(
      "fills the width, at any width, with nothing below it cut",
      everywhere,
      async ({ page }) => {
        await start(page);
        for (const width of [1000, 500, 320]) {
          await page.setViewportSize({ width, height: 800 });
          const [line] = await lines(page, "line");
          expect(line?.part, `at ${width}px`).toBeGreaterThan(0.98);
          expect(line?.part, `at ${width}px`).toBeLessThanOrEqual(1.001);
        }
      },
    );

    test(
      "makes its line as tall as the letters are, so that it covers nothing",
      everywhere,
      async ({ page }) => {
        await start(page, webFont);
        const below = page.getByTestId("below");
        for (const width of [1000, 500, 320]) {
          await page.setViewportSize({ width, height: 800 });
          await page.evaluate(() => document.fonts.ready);
          const [line] = await lines(page, "line");
          // Line height by width: the same at every size.
          expect((line?.height ?? 0) / (line?.width ?? 1), `at ${width}px`).toBeCloseTo(0.19, 1);
          const shown = await below.screenshot();
          await page.getByTestId("line").evaluate((el) => el.style.setProperty("opacity", "0"));
          expect(shown.equals(await below.screenshot()), `bare at ${width}px`).toBe(true);
          await page.getByTestId("line").evaluate((el) => el.style.removeProperty("opacity"));
        }
      },
    );

    test("wraps what is too long at min, and stops at max", everywhere, async ({ page }) => {
      await start(page);
      await page.setViewportSize({ width: 320, height: 800 });
      const [long] = await lines(page, "long");
      expect(long?.height).toBeGreaterThan(24 * 2);
      expect(long?.part).toBeLessThanOrEqual(1.001);
      const [most] = await lines(page, "most");
      expect(most?.height).toBeLessThan(40 * 1.3);
      expect(most?.part).toBeLessThan(0.5);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
    });

    test("gives the lines of a poster a size each", everywhere, async ({ page }) => {
      await start(page);
      const [first, second] = await lines(page, "poster");
      expect(first?.part).toBeGreaterThan(0.98);
      expect(second?.part).toBeGreaterThan(0.98);
      expect(first?.height).toBeGreaterThan((second?.height ?? 0) * 1.1);
    });
  });
}

test("only shrinks without grow", everywhere, async ({ page }) => {
  // In a narrow font the name would fit as it is.
  await open(page, { host: "body{font-family:Arial!important}" });
  const [shrunk] = await lines(page, "shrunk");
  expect(shrunk?.part).toBeGreaterThan(0.98);
  expect(shrunk?.height).toBeLessThan(24);
  const [kept] = await lines(page, "kept");
  expect(kept?.height).toBeCloseTo(24, 0);
});

test("fills a box and never breaks a word", everywhere, async ({ page }) => {
  await open(page);
  const [number] = await lines(page, "number");
  expect(number?.part).toBeGreaterThan(0.95);
  expect(number?.height).toBeLessThanOrEqual(100);
  const [box] = await lines(page, "box");
  expect(box?.height).toBeGreaterThan(70);
  expect(box?.height).toBeLessThanOrEqual(120);
});
