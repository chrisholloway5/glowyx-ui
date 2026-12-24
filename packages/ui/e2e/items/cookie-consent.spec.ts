import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("cookie-consent");

test.use({ contextOptions: { reducedMotion: "reduce" } });

const question = (page: Page) => page.getByRole("region", { name: "Cookies" });

test("both answers have one size, and what has the focus is never behind the bar", async ({
  page,
}) => {
  await open(page, "Bar");
  const bar = question(page);
  await expect(bar).toBeInViewport({ ratio: 1 });
  const reject = await bar.getByRole("button", { name: "Reject all" }).boundingBox();
  const accept = await bar.getByRole("button", { name: "Accept all" }).boundingBox();
  expect(accept?.width).toBeCloseTo(reject?.width ?? 0, 1);
  expect(accept?.height).toBe(reject?.height);
  expect(accept?.y).toBe(reject?.y);
  /** What has the focus, once it is above the bar: the browser scrolls a moment after the key. */
  const clear = () =>
    page.evaluate(() => {
      const link = document.activeElement;
      const top = document.querySelector("[data-slot=cookie-consent]")?.getBoundingClientRect().top;
      const bottom = link?.getBoundingClientRect().bottom ?? Number.NaN;
      return bottom <= (top ?? 0) ? link?.textContent : "behind the bar";
    });
  await page.getByRole("link", { name: "Link 10", exact: true }).focus();
  for (let at = 11; at <= 40; at += 1) {
    await page.keyboard.press("Tab");
    await expect.poll(clear).toBe(`Link ${at}`);
  }
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
});

test("Tab comes to the question first, and the focus goes on to the page", async ({ page }) => {
  await open(page, "Corner");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Reject all" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(question(page)).toHaveCount(0);
  await expect(page.getByRole("main")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Link 1", exact: true })).toBeFocused();
});

test("an answer is there after a reload, without a question for a moment", async ({ page }) => {
  await open(page, "Bar");
  await page.getByRole("button", { name: "Accept all" }).click();
  await expect.poll(() => page.evaluate(() => document.cookie)).toContain("cookie-consent=");
  await page.addInitScript(() => {
    const seen = () => {
      if (document.querySelector("[data-slot=cookie-consent]")) {
        document.documentElement.dataset.flashed = "";
      }
    };
    new MutationObserver(seen).observe(document, { childList: true, subtree: true });
  });
  await open(page, "Bar");
  await page.getByRole("button", { name: "Cookie settings" }).click();
  await expect(page.getByRole("switch", { name: "Analytics" })).toBeChecked();
  await expect(page.locator("html[data-flashed]")).toHaveCount(0);
});

test("an answer in one tab closes the question in another", async ({ page, context }) => {
  const other = await context.newPage();
  await open(other, "Bar");
  await expect(question(other)).toBeVisible();
  await open(page, "Bar");
  await page.getByRole("button", { name: "Reject all" }).click();
  await expect.poll(() => page.evaluate(() => document.cookie)).toContain("cookie-consent=");
  // Playwright's tabs are all in view, so nobody tells this one that it is seen again.
  await other.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(question(other)).toHaveCount(0);
});

test("in the center the preferences take the question's place, and it comes back", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Center");
  const ask = page.getByRole("dialog", { name: "Cookies on this site" });
  const settings = page.getByRole("dialog", { name: "Cookie settings" });
  await expect(ask).toBeFocused();
  await page.keyboard.press("Escape");
  await page.mouse.click(5, 5);
  await expect(ask).toBeVisible();
  await page.getByRole("button", { name: "Choose cookies" }).click();
  await expect(ask).toHaveCount(0);
  await expect(settings).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(settings).toHaveCount(0);
  await expect(ask).toBeVisible();
  await expect.poll(() => ask.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  await page.getByRole("button", { name: "Choose cookies" }).click();
  await settings.getByRole("switch", { name: "Analytics" }).click();
  await settings.getByRole("button", { name: "Save choices" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("main")).toBeFocused();
});

test("with large text on a phone there is room for the switches, not only for the buttons", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 720 });
  await open(page, "Bar");
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  await page.getByRole("button", { name: "Choose cookies" }).click();
  const settings = page.getByRole("dialog", { name: "Cookie settings" });
  const body = settings.locator("[data-slot=bottom-sheet-body]");
  await expect(settings).toBeVisible();
  const { shown, whole } = await body.evaluate((el) => ({
    shown: el.clientHeight,
    whole: el.scrollHeight,
  }));
  expect(shown).toBeGreaterThanOrEqual(Math.min(whole, 240));
  await settings.getByRole("switch", { name: "Analytics" }).click();
  await settings.getByRole("button", { name: "Save choices" }).click();
  await expect(settings).toHaveCount(0);
});

test("long words break instead of being cut off", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await open(page, "LongWords");
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  await page.getByRole("button", { name: "Choose cookies" }).click();
  const card = question(page);
  await expect(card.getByRole("switch")).toBeVisible();
  const { width, room, cut } = await card.evaluate((el) => ({
    width: el.scrollWidth,
    room: el.clientWidth,
    cut: [...el.querySelectorAll("button, label, [data-slot=cookie-consent-name]")]
      .filter(
        (each) =>
          each.scrollWidth > each.clientWidth && getComputedStyle(each).display !== "inline",
      )
      .map((each) => each.textContent),
  }));
  expect(cut).toEqual([]);
  expect(width).toBe(room);
});
