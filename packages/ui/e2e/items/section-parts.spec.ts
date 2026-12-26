import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("section-parts");

const box = async (page: Page, selector: string) => {
  const found = await page.locator(selector).boundingBox();
  if (!found) throw new Error(`${selector} has no box`);
  return { ...found, right: found.x + found.width, bottom: found.y + found.height };
};

/** From the end of what one section holds to the beginning of what the next one holds. */
const between = async (page: Page, first: string, second: string) => {
  const [above, below] = [
    await box(page, `#${first} [data-testid=block]`),
    await box(page, `#${second} [data-testid=block]`),
  ];
  return Math.round(below.y - above.bottom);
};

test("two sections on one ground share the space between them", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, "Rhythm");
  expect(await between(page, "one", "two")).toBe(96);
  // A band has its whole space on both sides of its edge, and so has one that asks for it.
  expect(await between(page, "two", "three")).toBe(192);
  expect(await between(page, "three", "four")).toBe(192);
  // One hairline between the two, not two.
  expect(await between(page, "five", "six")).toBe(193);
  // The caller's own space below holds, and a small section comes closer than the others.
  expect(await between(page, "seven", "eight")).toBe(12 + 56);

  await page.setViewportSize({ width: 390, height: 800 });
  expect(await between(page, "one", "two")).toBe(64);
});

test("one number changes the rhythm of the whole page", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, "Rhythm");
  await page.evaluate(() =>
    document.documentElement.style.setProperty("--glowyx-section-parts-rhythm", "0.5"),
  );
  expect(await between(page, "one", "two")).toBe(48);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`the site's logo, a hero and a section begin on one line, ${dir}`, async ({ page }) => {
    await open(page, "Edges", { dir });
    for (const width of [320, 390, 768, 1024, 1280, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      const start = async (id: string) => {
        const { x, right } = await box(page, id);
        return Math.round(dir === "ltr" ? x : width - right);
      };
      const logo = await start("#logo");
      expect(await start("#hero-copy"), `the hero at ${width}`).toBe(logo);
      expect(await start("#header"), `the section at ${width}`).toBe(logo);
      // A bleed goes to the edge at every width, a panel on a phone only.
      expect(await start("#bleed"), `the bleed at ${width}`).toBe(0);
      expect(await start("#panel"), `the panel at ${width}`).toBe(width < 672 ? 0 : logo);
      if (width >= 1024) {
        const media = await box(page, "#hero-media");
        expect(Math.round(dir === "ltr" ? media.right : width - media.x)).toBe(width);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  });
}

test("a split header sets the words beside the end of the title", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, "Split");
  for (const [title, beside] of [
    ["#title", "#text"],
    ["#other-title", "#actions"],
  ] as const) {
    const [one, two] = [await box(page, title), await box(page, beside)];
    expect(two.x).toBeGreaterThan(one.right);
    expect(Math.abs(two.bottom - one.bottom)).toBeLessThanOrEqual(1);
  }
  await page.setViewportSize({ width: 390, height: 900 });
  expect((await box(page, "#text")).y).toBeGreaterThan((await box(page, "#title")).bottom);
  expect((await box(page, "#text")).x).toBe((await box(page, "#title")).x);
});

test("a word of 59 letters stays inside 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await open(page, "LongWord");
  // What sticks out of a section is clipped, so the page's width alone wouldn't show it.
  for (const part of ["eyebrow", "title", "description"]) {
    const words = page.locator(`[data-slot=section-${part}]`);
    expect(await words.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
    expect((await box(page, `[data-slot=section-${part}]`)).right).toBeLessThanOrEqual(304.5);
  }
});

for (const dark of [false, true]) {
  test(`what stands on the brand's colour has other colours, ${dark ? "dark" : "light"}`, async ({
    page,
  }) => {
    await open(page, "OnPrimary", { dark });
    const color = (selector: string, property: "color" | "backgroundColor" | "borderTopColor") =>
      page.locator(selector).evaluate((element, name) => {
        // Through a canvas, so that two ways to write one colour are equal.
        const context = document.createElement("canvas").getContext("2d");
        if (!context) throw new Error("There is no canvas");
        context.fillStyle = getComputedStyle(element)[name];
        context.fillRect(0, 0, 1, 1);
        return context.getImageData(0, 0, 1, 1).data.join(" ");
      }, property);
    const ground = await color("[data-slot=section]", "backgroundColor");
    const ink = await color("[data-slot=section]", "color");
    expect(ink).not.toBe(ground);
    expect(await color("a", "color")).toBe(ink);
    expect(await color("button", "backgroundColor")).toBe(ink);
    expect(await color("button", "color")).toBe(ground);
    expect(await color("input", "color")).toBe(ink);
    expect(await color("input", "backgroundColor")).toBe(ground);
  });
}

test("what is sticky in a section sticks to the window", async ({ page }) => {
  await open(page, "Sticky");
  await page.evaluate(() => window.scrollTo({ top: 900, behavior: "instant" }));
  expect((await box(page, "#sticky")).y).toBe(0);
});
