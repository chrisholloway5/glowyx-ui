import { expect, type Page, test } from "@playwright/test";
import { test as withClipboard } from "../clipboard.js";
import { fixture } from "../support.js";

const open = fixture("../items/selection-sums.fixture");
const everywhere = { tag: "@engines" };

const cell = (page: Page, place: string) => page.locator(`[data-grid-cell="${place}"]`);
const sum = (page: Page) => page.locator("[data-kind=sum] [data-slot=selection-sums-value]");

for (const width of [900, 320]) {
  test(`nothing moves when a block is marked, ${width}px wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await open(page);
    const top = () => page.getByText("Below").evaluate((el) => el.getBoundingClientRect().top);
    const before = await top();
    await cell(page, "0:0").click();
    expect(await top()).toBe(before);
    await page.keyboard.press("Shift+ArrowDown");
    await expect(sum(page)).toHaveText("1");
    expect(await top()).toBe(before);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  });
}

withClipboard(
  "copies the plain number to the clipboard",
  everywhere,
  async ({ page, browserName }) => {
    // With an address: from a page without one, Safari puts nothing into the clipboard for others.
    const address = "https://glowyx.test/";
    await page.route(address, (route) => route.fulfill({ contentType: "text/html", body: "" }));
    await page.goto(address);
    await open(page);
    await cell(page, "1:1").click();
    await page.keyboard.press("Control+Space");
    await expect(sum(page)).toHaveText("799,990,000");
    if (browserName === "chromium") {
      await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    }
    await page.getByRole("button", { name: "Sum 799,990,000, copy" }).click();
    await expect(page.locator("[data-kind=sum] [data-on]")).toBeVisible();
    // On Windows, Playwright's WebKit puts nothing into the clipboard that comes from a page.
    if (browserName === "webkit" && process.platform === "win32") return;
    // Pasted as a person would: not every browser lets a page read the clipboard.
    await page.evaluate(() => {
      const field = document.createElement("input");
      document.body.append(field);
      field.focus();
    });
    await page.keyboard.press("ControlOrMeta+v");
    await expect(page.locator("body > input")).toHaveValue("799990000");
  },
);

test("answers the keys while two hundred thousand cells are added up", async ({ page }) => {
  await open(page);
  await cell(page, "0:0").click();
  const longest = page.evaluate(
    () =>
      new Promise<number>((done) => {
        let most = 0;
        new PerformanceObserver((list) => {
          for (const { duration } of list.getEntries()) most = Math.max(most, duration);
        }).observe({ entryTypes: ["longtask"] });
        const end = setInterval(() => {
          const text = document.querySelector("[data-kind=sum]")?.textContent ?? "";
          if (!/^Sum [\d,.]{9,}/.test(text)) return;
          clearInterval(end);
          done(most);
        }, 20);
      }),
  );
  await page.keyboard.press("Control+a");
  await expect(sum(page)).toHaveText("…");
  // All in one go it takes several hundred.
  expect(await longest).toBeLessThan(200);
  await expect(sum(page)).toHaveText("4,000,000,000");
});
