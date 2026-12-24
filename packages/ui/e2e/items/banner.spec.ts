import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("banner");
test.use({ viewport: { width: 800, height: 600 } });

const box = async (page: Page, name: string) => {
  const found = await page.getByRole("region", { name }).boundingBox();
  if (!found) throw new Error(`${name} isn't there`);
  return found;
};

test("fixed ones stand under each other, and nothing with the focus is under them", async ({
  page,
}) => {
  await open(page, "Fixed");
  const [first, second, third] = [
    await box(page, "first"),
    await box(page, "second"),
    await box(page, "third"),
  ];
  expect(first).toMatchObject({ x: 0, y: 0, width: 800, height: 48 });
  expect(second.y).toBeCloseTo(48, 0);
  expect(third.y + third.height).toBeCloseTo(600, 0);

  const field = (n: number) => page.getByRole("textbox", { name: `Field ${n}`, exact: true });
  const isClear = async (n: number) => {
    const at = await field(n).boundingBox();
    if (!at) throw new Error("no field");
    expect(at.y).toBeGreaterThanOrEqual(second.y + second.height);
    expect(at.y + at.height).toBeLessThanOrEqual(third.y);
  };
  await field(12).focus();
  for (let n = 13; n < 24; n += 1) {
    await page.keyboard.press("Tab");
    await expect(field(n)).toBeFocused();
    await isClear(n);
  }
  for (let n = 22; n > 8; n -= 1) await page.keyboard.press("Shift+Tab");
  await isClear(9);

  await page.getByRole("button", { name: "Close first" }).click();
  await expect(page.getByRole("region", { name: "first" })).toHaveCount(0);
  await expect.poll(async () => (await box(page, "second")).y).toBe(0);
});

test("a sticky one stays at the top, and closed there the focus doesn't jump back", async ({
  page,
}) => {
  await open(page, "Sticky");
  expect((await box(page, "first")).y).toBe(100);
  await page.evaluate(() => window.scrollTo(0, 900));
  await expect.poll(async () => (await box(page, "first")).y).toBe(0);
  await page.getByRole("button", { name: "Close first" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("region", { name: "first" })).toHaveCount(0);
  await expect(page.getByRole("textbox").and(page.locator(":focus"))).toBeInViewport();
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(700);
});

test("what is below follows it as it closes, and doesn't jump", async ({ page }) => {
  await open(page, "Static");
  const after = page.getByRole("button", { name: "After" });
  const top = async () => (await after.boundingBox())?.y ?? 0;
  const start = await top();
  await page.evaluate(() => {
    const { animate } = Element.prototype;
    Element.prototype.animate = function (...args) {
      const folding = animate.apply(this, args);
      folding.pause();
      return Object.assign(window, { folding }).folding;
    };
  });
  await page.getByRole("button", { name: "Close first" }).focus();
  await page.keyboard.press("Enter");
  await expect(after).toBeFocused();
  expect(await top()).toBeCloseTo(start, 0);
  await page.evaluate(() => {
    (window as unknown as { folding: Animation }).folding.currentTime = 149.99;
  });
  const last = await top();
  expect(last).toBeLessThan(start - 40);
  await page.evaluate(() => (window as unknown as { folding: Animation }).folding.finish());
  await expect(page.getByRole("region", { name: "first" })).toHaveCount(0);
  expect(last - (await top())).toBeLessThanOrEqual(1);
});

test("closed once, it isn't drawn for one frame at the next visit", async ({ page }) => {
  await open(page, "Static");
  await page.getByRole("button", { name: "Close second" }).click();
  await expect(page.getByRole("region", { name: "second" })).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => localStorage.getItem("second"))).toContain("true");
  await page.addInitScript(() => {
    const seen: string[] = [];
    Object.assign(window, { seen });
    const look = () => {
      for (const region of document.querySelectorAll("section")) {
        const name = region.getAttribute("aria-label") ?? "";
        if (!seen.includes(name)) seen.push(name);
      }
      requestAnimationFrame(look);
    };
    look();
  });
  await page.reload();
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => (window as unknown as { seen: string[] }).seen)).toEqual([
    "first",
  ]);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`at 320 px with twice the text nothing is cut off or covered, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await open(page, "Static", { dir });
    await page.addStyleTag({ content: "html{font-size:200%}" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    const banner = page.getByRole("region", { name: "first" });
    const text = await banner.locator("[data-slot=banner-text]").boundingBox();
    const close = await banner.getByRole("button").boundingBox();
    const link = await banner.getByRole("link").boundingBox();
    if (!text || !close || !link) throw new Error("a part is missing");
    if (dir === "ltr") expect(text.x + text.width).toBeLessThanOrEqual(close.x);
    else expect(text.x).toBeGreaterThanOrEqual(close.x + close.width);
    expect(link.y).toBeGreaterThanOrEqual(text.y + text.height);
  });
}

test("a button with long words stays in a narrow banner", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page, "LongAction");
  const button = page.getByRole("button");
  expect((await button.boundingBox())?.height).toBe(32);
  await page.addStyleTag({ content: "html{font-size:200%}" });
  const at = await button.boundingBox();
  if (!at) throw new Error("no button");
  expect(at.x + at.width).toBeLessThanOrEqual(320);
  expect(await button.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0);
});
