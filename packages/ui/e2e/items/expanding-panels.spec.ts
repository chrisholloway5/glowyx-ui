import { expect, type Locator, type Page, test } from "@playwright/test";
import { contrastNextToText, itemPage, testEffectPage } from "./page.js";

const { open } = itemPage("expanding-panels");
testEffectPage("expanding-panels", open, { scene: "Row" });

const panels = (page: Page) => page.locator("[data-slot=expanding-panel]");
const widths = (page: Page) =>
  panels(page).evaluateAll((all) => all.map((el) => el.getBoundingClientRect().width));
const boxOf = async (el: Locator) => {
  const box = await el.boundingBox();
  if (!box) throw new Error("No box");
  return box;
};

test("fills the row at every frame, and never lays the words out anew", async ({ page }) => {
  await open(page, "Row");
  const seen = await page.evaluate(async () => {
    const all = [...document.querySelectorAll<HTMLElement>("[data-slot=expanding-panel]")];
    const press = (i: number) => all[i]?.querySelector("button")?.click();
    const words = all[3]?.querySelector("p") as HTMLElement;
    const picture = all[3]?.querySelector("[data-expanding-panels-picture]") as HTMLElement;
    const frames: { sum: number; third: number; words: string; picture: number }[] = [];
    press(3);
    for (let i = 0; i < 60; i++) {
      await new Promise(requestAnimationFrame);
      // A third one in the middle of the way.
      if (i === 8) press(1);
      if (i === 14) press(3);
      frames.push({
        sum: all.reduce((sum, el) => sum + el.getBoundingClientRect().width, 0),
        third: all[3]?.offsetWidth ?? 0,
        words: `${words.offsetWidth} × ${words.offsetHeight}`,
        picture: picture.offsetWidth,
      });
    }
    return frames;
  });
  const row = await boxOf(page.locator("[data-expanding-panels-row]"));
  for (const { sum } of seen) expect(Math.abs(sum - (row.width - 4 * 8))).toBeLessThan(1);
  expect(new Set(seen.map(({ third }) => third)).size).toBeGreaterThan(5);
  expect(new Set(seen.map(({ words }) => words)).size).toBe(1);
  expect(new Set(seen.map(({ picture }) => picture)).size).toBe(1);
  // What the CSS worked out ahead is what the browser gives it.
  await expect
    .poll(async () => {
      const [wide, body] = await panels(page)
        .nth(3)
        .evaluate((el) => [
          el.getBoundingClientRect().width,
          el.querySelector("[data-expanding-panels-body]")?.getBoundingClientRect().width ?? 0,
        ]);
      return Math.abs((wide ?? 0) - (body ?? 0));
    })
    .toBeLessThan(1);
});

test("the whole of a closed panel is a button, and an open one leaves its link alone", async ({
  page,
}) => {
  await open(page, "Row");
  const { x, y } = await boxOf(panels(page).nth(4));
  await page.mouse.click(x + 10, y + 10);
  const last = page.getByRole("button", { name: "Place 5" });
  await expect(last).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("link", { name: "Go to Place 5" }).click({ trial: true });
});

test("opens under a pointer that rests, and stays under it", async ({ page }) => {
  await open(page, "Row");
  const { x, y } = await boxOf(panels(page).nth(2));
  await page.mouse.move(x + 3, y + 40);
  await expect(page.getByRole("button", { name: "Place 3" })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await page.waitForTimeout(700);
  await expect(page.getByRole("button", { name: "Place 3" })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
});

for (const [way, place] of [
  ["back to the last one", 1],
  ["on to the next one", 4],
] as const)
  test(`opens under a mouse that goes ${way} just as another one opens`, async ({ page }) => {
    // The third one opens a moment after the mouse came. Chromium could lose sight of the mouse when it
    // went on right then, so it goes on a little later each time.
    test.slow();
    for (let wait = 88; wait <= 127; wait += 3) {
      await open(page, "Row");
      const third = await boxOf(panels(page).nth(2));
      const { x, y } = await boxOf(panels(page).nth(place - 1));
      await page.mouse.move(third.x + 3, third.y + 40);
      await page.waitForTimeout(wait);
      await page.mouse.move(x + 3, y + 40);
      await page.waitForTimeout(250);
      await expect(
        page.getByRole("button", { name: `Place ${place}` }),
        `after ${wait} ms`,
      ).toHaveAttribute("aria-expanded", "true");
    }
  });

test("only a closed panel's button lies over the whole of it", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Row");
  const cover = (place: number) =>
    page
      .getByRole("button", { name: `Place ${place}` })
      .evaluate((button) => getComputedStyle(button, "::after").visibility);
  expect(await cover(1)).toBe("hidden");
  for (const place of [2, 3, 4, 5]) expect(await cover(place)).toBe("visible");
});

test("Tab passes the titles and the open link, and opens nothing", async ({ page }) => {
  await open(page, "Row");
  const stops: string[] = [];
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    stops.push(
      await page.evaluate(
        () =>
          document.activeElement?.querySelector("[data-expanding-panels-title]")?.textContent ??
          document.activeElement?.textContent ??
          "",
      ),
    );
  }
  expect(stops).toEqual(["Place 1", "Go to Place 1", "Place 2", "Place 3", "Place 4", "Place 5"]);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Place 5" })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
});

test("lies under each other where it is narrow", async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 800 });
  await open(page, "Row");
  // Firefox draws the page once as if it were wide, and glides from there.
  await expect.poll(async () => (await boxOf(panels(page).nth(1))).height).toBe(48);
  const [first, second] = [await boxOf(panels(page).first()), await boxOf(panels(page).nth(1))];
  expect(second.y).toBeGreaterThanOrEqual(first.y + first.height);
  expect(second.width).toBe(first.width);
  expect(first.height).toBeGreaterThan(second.height * 2);
  expect(second.height).toBeGreaterThanOrEqual(48);
});

test("keeps many of them 48px wide, and brings the open one into sight", async ({ page }) => {
  await open(page, "Many");
  for (const width of await widths(page)) expect(width).toBeGreaterThanOrEqual(47.9);
  const last = page.getByRole("button", { name: "Place 14" });
  await last.focus();
  await page.keyboard.press("Enter");
  await expect
    .poll(async () => {
      const [row, panel] = [
        await boxOf(page.locator("[data-expanding-panels-row]")),
        await boxOf(panels(page).last()),
      ];
      return panel.width > 200 && panel.x + panel.width <= row.x + row.width + 1;
    })
    .toBe(true);
});

test("a word that is longer than the panel wraps", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page, "LongWord");
  const [body, title] = [
    await boxOf(page.locator("[data-expanding-panels-body]")),
    await boxOf(page.locator("[data-expanding-panels-title]")),
  ];
  expect(title.x + title.width).toBeLessThanOrEqual(body.x + body.width);
  expect(title.height).toBeGreaterThan(40);
});

test("one alone fills the row", async ({ page }) => {
  await open(page, "Alone");
  const [width] = await widths(page);
  expect(width).toBe((await boxOf(page.locator("[data-expanding-panels-row]"))).width);
});

test("its words can be read on a white picture, open and closed", async ({ page }) => {
  await open(page, "Row");
  const first = panels(page).first().locator("[data-expanding-panels-content]");
  expect((await contrastNextToText(page, first, [0]))[0]).toBeGreaterThan(4.5);
  const closed = panels(page).nth(1).locator("[data-expanding-panels-side]");
  expect((await contrastNextToText(page, closed, [0]))[0]).toBeGreaterThan(4.5);
});

test("is all open on paper, one under the other", async ({ page }) => {
  await page.emulateMedia({ media: "print" });
  await open(page, "Row");
  const all = panels(page).locator("[data-expanding-panels-content]");
  for (const content of await all.all()) await expect(content).toBeVisible();
  const [first, second] = [await boxOf(panels(page).first()), await boxOf(panels(page).nth(1))];
  expect(second.y).toBeGreaterThanOrEqual(first.y + first.height);
  await expect(page.locator("[data-expanding-panels-picture]").first()).toBeHidden();
});

test("changes at once with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Row");
  const [before, after] = await page.evaluate(() => {
    const all = [...document.querySelectorAll<HTMLElement>("[data-slot=expanding-panel]")];
    const first = all[0]?.offsetWidth ?? 0;
    all[2]?.querySelector("button")?.click();
    return new Promise<number[]>((done) =>
      requestAnimationFrame(() =>
        requestAnimationFrame(() => done([first, all[2]?.offsetWidth ?? 0])),
      ),
    );
  });
  expect(after).toBe(before);
});
