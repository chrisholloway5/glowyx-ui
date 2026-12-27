import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/hero-parts.fixture", "body{margin:0}");

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It has no box");
  return { ...found, right: found.x + found.width, bottom: found.y + found.height };
};

const part = (page: Page, hero: string, slot: string) =>
  page.getByTestId(hero).locator(`[data-slot=${slot}]`);

const fontSize = (locator: Locator) =>
  locator.evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize));

const pageWidth = (page: Page) =>
  page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);

test("the headline grows with the reader's text size, at every width", async ({ page }) => {
  await open(page);
  for (const width of [320, 768, 1280]) {
    await page.setViewportSize({ width, height: 720 });
    for (const hero of ["basic", "second", "long"]) {
      const title = part(page, hero, "hero-title");
      const before = await fontSize(title);
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
      });
      expect((await fontSize(title)) / before, `${hero} at ${width}`).toBeGreaterThan(1.3);
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "";
      });
    }
  }
});

test("a language with signs above and below its letters has room for them", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const title = part(page, "basic", "hero-title");
  /** The height of a line, as a part of the letters' size. */
  const line = (lang: string) =>
    title.evaluate((element, lang) => {
      element.setAttribute("lang", lang);
      const { lineHeight, fontSize } = getComputedStyle(element);
      return Number.parseFloat(lineHeight) / Number.parseFloat(fontSize);
    }, lang);
  const latin = await line("en");
  expect(latin).toBeLessThan(1.1);
  const languages = ["hi", "ar-EG", "th", "vi"];
  for (const lang of languages) expect(await line(lang), lang).toBeGreaterThan(1.22);
  // The stylesheet that knows every language says it instead, and leaves Vietnamese to the headline.
  const sheet = join(import.meta.dirname, "../../src/styles/language-styles.css");
  await page.addStyleTag({ content: readFileSync(sheet, "utf8") });
  for (const lang of languages) expect(await line(lang), lang).toBeGreaterThan(1.17);
  expect(await line("ur")).toBeGreaterThan(1.7);
  expect(await line("en")).toBeCloseTo(latin, 3);
});

test("a word of 40 letters stays inside 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page);
  // What sticks out of a hero is clipped, so the page alone wouldn't show it.
  for (const slot of ["hero-eyebrow", "hero-title", "hero-text"]) {
    const words = part(page, "long", slot);
    expect((await box(words)).right).toBeLessThanOrEqual(304.5);
    expect(await words.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
  }
  const [content, room] = await pageWidth(page);
  expect(content).toBe(room);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`words and picture stand side by side, and bleed reaches the edge, ${dir}`, async ({
    page,
  }) => {
    await open(page, { dir });
    for (const width of [1280, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      const [copy, media] = [
        await box(part(page, "bleed", "hero-copy")),
        await box(part(page, "bleed", "hero-media")),
      ];
      const [content, room] = await pageWidth(page);
      expect(content).toBe(room);
      expect(media.y).toBeLessThan(copy.bottom);
      if (dir === "ltr") {
        expect(media.x).toBeGreaterThan(copy.right);
        expect(media.right).toBeCloseTo(room ?? 0, 0);
      } else {
        expect(media.right).toBeLessThan(copy.x);
        expect(media.x).toBeCloseTo(0, 0);
      }
      const card = await box(part(page, "start", "hero-media"));
      expect(card.width).toBeLessThan(600);
    }
    await page.setViewportSize({ width: 768, height: 900 });
    const below = await box(part(page, "bleed", "hero-media"));
    expect(below.y).toBeGreaterThan((await box(part(page, "bleed", "hero-copy"))).bottom);
  });
}

test("a picture that bleeds to the lower edge leaves the words their space", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await open(page);
  for (const hero of ["higher-auto", "higher-screen"]) {
    const frame = await box(page.getByTestId(hero));
    expect((await box(part(page, hero, "hero-media"))).bottom, hero).toBeCloseTo(frame.bottom, 0);
    const copy = await box(part(page, hero, "hero-copy"));
    expect(frame.bottom - copy.bottom, hero).toBeGreaterThanOrEqual(63.5);
  }
});

test("a word of 13 letters isn't broken beside a picture", async ({ page }) => {
  await open(page);
  for (const width of [1024, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const hero of ["beside-md", "beside-lg"]) {
      const lines = await part(page, hero, "hero-title").evaluate((title) => {
        const range = document.createRange();
        range.selectNodeContents(title);
        return range.getClientRects().length;
      });
      expect(lines, `${hero} at ${width}`).toBe(1);
    }
  }
});

test("each button has a line to itself in a narrow column, on a wide page too", async ({
  page,
}) => {
  await open(page);
  const actions = part(page, "narrow", "hero-actions");
  const { width } = await box(actions);
  const widths = await actions
    .locator("> *")
    .evaluateAll((all) => all.map((each) => each.getBoundingClientRect().width));
  expect(widths).toEqual([width, width, width]);
  const [first, second] = await part(page, "basic", "hero-actions").locator("> *").all();
  if (!first || !second) throw new Error("There are two buttons");
  expect((await box(first)).y).toBe((await box(second)).y);
});

test("a hero as high as the window leaves out the bar on top, and grows with its text", async ({
  page,
}) => {
  await open(page, { host: ":root{--glowyx-inset-top:64px}" });
  const { height } = page.viewportSize() ?? { height: 0 };
  expect((await box(page.getByTestId("screen"))).height).toBeCloseTo(height - 64, 0);
  await page.setViewportSize({ width: 320, height: 300 });
  const [hero, copy] = [
    await box(page.getByTestId("screen")),
    await box(part(page, "screen", "hero-copy")),
  ];
  expect(hero.bottom).toBeGreaterThan(copy.bottom);
  expect(hero.height).toBeGreaterThan(300);
});

test("light words keep 4.5:1 over a white picture", async ({ page }) => {
  await open(page);
  for (const width of [320, 1024, 1100, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const hero of ["white-start", "white-center", "media-over-media"]) {
      const words = page
        .getByTestId(hero)
        .locator(
          "[data-slot=hero-eyebrow],[data-slot=hero-title],[data-slot=hero-text],[data-slot=hero-note]",
        );
      for (const word of await words.all()) {
        const color = await word.evaluate((element) => getComputedStyle(element).color);
        await word.evaluate((element) => {
          element.style.color = "transparent";
          // At the window's edge a picture gets a white row from beyond it.
          element.scrollIntoView({ block: "center", behavior: "instant" });
        });
        const picture = (await word.screenshot()).toString("base64");
        await word.evaluate((element) => {
          element.style.color = "";
        });
        const ratio = await page.evaluate(
          async ([picture, color]) => {
            const image = new Image();
            image.src = `data:image/png;base64,${picture}`;
            await image.decode();
            const canvas = new OffscreenCanvas(image.width, image.height + 1);
            const context = canvas.getContext("2d");
            if (!context) throw new Error("There is no canvas");
            context.drawImage(image, 0, 0);
            context.fillStyle = color ?? "";
            context.fillRect(0, image.height, 1, 1);
            const { data } = context.getImageData(0, 0, image.width, image.height + 1);
            const light = (at: number) =>
              [0.2126, 0.7152, 0.0722].reduce((sum, share, i) => {
                const value = (data[at + i] ?? 0) / 255;
                return (
                  sum +
                  share * (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
                );
              }, 0);
            const text = light(image.width * image.height * 4);
            let worst = 0;
            for (let at = 0; at < image.width * image.height * 4; at += 4) {
              worst = Math.max(worst, light(at));
            }
            return (text + 0.05) / (worst + 0.05);
          },
          [picture, color],
        );
        expect(ratio, `${hero} at ${width}`).toBeGreaterThan(4.5);
      }
    }
  }
});
