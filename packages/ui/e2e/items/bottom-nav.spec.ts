import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/bottom-nav.fixture", "body{margin:0}");
test.use({ viewport: { width: 320, height: 640 } });

const nav = (page: Page) => page.getByRole("navigation");
const bottomOf = async (page: Page) => {
  const box = await nav(page).boundingBox();
  return box ? Math.round(box.y + box.height) : Number.NaN;
};
const toEnd = (page: Page) => page.evaluate(() => scrollTo(0, document.body.scrollHeight));

test("five places fit a narrow phone, each big enough for a finger", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  expect(await bottomOf(page)).toBe(640);
  for (const button of await nav(page).getByRole("button").all()) {
    const box = await button.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(48);
    expect(box?.width).toBeGreaterThanOrEqual(44);
    const cut = await button
      .locator("[data-slot=bottom-nav-label]")
      .evaluate((el) => el.scrollWidth > el.clientWidth);
    expect(cut).toBe(false);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

// The same width in letters: a phone's, and twice of both.
for (const [width, text] of [
  [320, 100],
  [640, 200],
] as const) {
  test(`a long name goes on in a second line at ${width}px and ${text}% text`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page);
    await page.setViewportSize({ width, height: 640 });
    await page.addStyleTag({ content: `html{font-size:${text}%}` });
    const scale = text / 100;
    const icons = async () =>
      Promise.all(
        (await page.locator("[data-slot=bottom-nav-icon]").all()).map(
          async (icon) => (await icon.boundingBox())?.y ?? Number.NaN,
        ),
      );
    const barHeight = async () => (await nav(page).boundingBox())?.height ?? Number.NaN;
    await expect.poll(barHeight).toBeCloseTo(57 * scale - (scale - 1), 0);
    await page.getByRole("button", { name: "Long names" }).click();
    const label = page.locator("[data-slot=bottom-nav-label]", { hasText: "Notifications" });
    const cut = await label.evaluate(
      (el) => el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight,
    );
    expect(cut).toBe(false);
    expect((await label.boundingBox())?.height).toBeCloseTo(32 * scale, 0);
    const tops = await icons();
    expect(Math.max(...tops) - Math.min(...tops)).toBeLessThanOrEqual(1.5 * scale);
    // The page hears of the higher bar.
    await expect
      .poll(async () => {
        const inset = await page.evaluate(() =>
          document.documentElement.style.getPropertyValue("--glowyx-inset-bottom"),
        );
        return Math.abs(Number.parseFloat(inset) - (await barHeight()));
      })
      .toBeLessThan(0.1);
  });
}

test("the last line and Back to Top are clear of it", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await toEnd(page);
  const up = page.getByRole("button", { name: "Back to top" });
  await expect(up).toBeVisible();
  const top = (await nav(page).boundingBox())?.y ?? 0;
  const last = await page.getByTestId("last").boundingBox();
  expect((last?.y ?? 0) + (last?.height ?? 0)).toBeLessThanOrEqual(top);
  await page.evaluate(() => scrollTo(0, 2000));
  await expect
    .poll(async () => {
      const box = await up.boundingBox();
      return Math.round(top - (box ? box.y + box.height : 0));
    })
    .toBe(16);
});

test("the current place again brings the page to its start", async ({ page }) => {
  await open(page);
  await toEnd(page);
  await nav(page).getByRole("button", { name: "Home" }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});

test("it leaves for the keyboard and comes back after it", async ({ page }) => {
  await open(page);
  await page.getByRole("textbox").focus();
  await expect(nav(page)).toBeVisible();
  await page.setViewportSize({ width: 320, height: 340 });
  await expect(page.locator("nav")).toBeHidden();
  await page.setViewportSize({ width: 320, height: 640 });
  await expect(nav(page)).toBeVisible();
  await expect.poll(() => bottomOf(page)).toBe(640);
});

test("floating it keeps its gap, leaves on the way down and is back at the end", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Float" }).click();
  await expect.poll(() => bottomOf(page)).toBe(628);
  const length = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.evaluate(() => scrollTo(0, 800));
  await expect.poll(() => bottomOf(page)).toBeGreaterThan(690);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(length);
  await page.evaluate(() => scrollTo(0, 700));
  await expect.poll(() => bottomOf(page)).toBe(628);
  await toEnd(page);
  await expect.poll(() => bottomOf(page)).toBe(628);
});

test("a wide window doesn't have it", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 640 });
  await open(page);
  await expect(page.locator("nav")).toBeHidden();
});
