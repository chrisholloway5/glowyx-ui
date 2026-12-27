import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-scroll-animation.fixture");
const host = "body{margin:0}";
test.use({ viewport: { width: 800, height: 600 } });

const opacity = (page: Page, name: string) =>
  page.getByTestId(name).evaluate((el) => Number(getComputedStyle(el).opacity));

for (const driver of ["the browser", "the script"] as const) {
  test(`goes with the page, driven by ${driver}`, { tag: "@engines" }, async ({ page }) => {
    // Where the browser has no timeline of its own, both are the script.
    if (driver === "the script") {
      await page.evaluate(() => Reflect.deleteProperty(window, "ViewTimeline"));
    }
    await open(page, { host });
    const at = async (name: string, value: number) =>
      expect.poll(() => opacity(page, name)).toBeCloseTo(value, 2);
    await at("page", 0);
    // It begins at 1000, and a way is 700.
    await page.evaluate(() => scrollTo(0, 750));
    await at("page", 0.5);
    await at("hidden", 0.357);
    await page.evaluate(() => scrollTo(0, 1400));
    await at("page", 1);
    // From 1200, 1000 high: the way is 1600.
    await at("stuck", 0.5);
    await page.evaluate(() => scrollTo(0, 0));
    await at("page", 0);

    await page.getByTestId("panel").evaluate((el) => el.scrollTo(0, 275));
    await at("panel-bar", 0.5);
  });
}

test("goes by the whole window below a bar that has its room kept", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, { host: `html{scroll-padding:200px 0 80px}${host}` });
  await page.evaluate(() => scrollTo(0, 750));
  await expect.poll(() => opacity(page, "page")).toBeCloseTo(0.5, 2);
});

test("is the finished thing on paper", async ({ page }) => {
  await open(page, { host });
  expect(await opacity(page, "page")).toBe(0);
  await page.emulateMedia({ media: "print" });
  await expect.poll(() => opacity(page, "page")).toBe(1);
  await page.emulateMedia({ media: "screen" });
  await expect.poll(() => opacity(page, "page")).toBe(0);
});
