import { expect, type Page, test } from "@playwright/test";
import { listen } from "./heard.js";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const show = { id: "site-footer-app", show: "block" };
const known = { state: "working", theme: "light" };

const choice = (page: Page, name: string) => page.getByRole("radio", { name });

test("is one slim row on a wide page, two on a phone, and never sticks out", async ({ page }) => {
  await openPiece(page, show, { props: known });
  // The state, the links and the switch, by the middle of each. In a wide font the links may take two lines.
  const rows = () =>
    page.locator("footer").evaluate((root) => {
      const middles = ['a[href="/status"]', "nav", "[role=radiogroup]"].map((one) => {
        const box = root.querySelector(one)?.getBoundingClientRect();
        return box ? box.top + box.height / 2 : 0;
      });
      return new Set(middles.map((middle) => Math.round(middle / 8))).size;
    });
  for (const [width, count, most] of [
    [1920, 1, 56],
    [1024, 1, 56],
    [768, 1, 56],
    [390, 2, 104],
    [320, 2, 104],
  ] as const) {
    await page.setViewportSize({ width, height: 600 });
    expect(await rows(), `${width}`).toBe(count);
    const { height = 0 } = (await page.locator("footer").boundingBox()) ?? {};
    expect(height, `${width}`).toBeLessThanOrEqual(most);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(over, `${width}`).toBeLessThanOrEqual(0);
  }
});

for (const width of [1280, 390]) {
  test(`goes by the Tab key as the row stands, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 600 });
    await openPiece(page, show, { props: known });
    const stops = await page
      .locator("footer :is(a, button, [role=radio][tabindex='0'])")
      .evaluateAll((all) =>
        all
          .filter((one) => one.getClientRects().length > 0)
          .map((one) => {
            const { top, height, left } = one.getBoundingClientRect();
            return { row: Math.round((top + height / 2) / 16), left };
          }),
      );
    expect(stops.length).toBeGreaterThanOrEqual(6);
    const asSeen = [...stops].sort((a, b) => a.row - b.row || a.left - b.left);
    expect(stops).toEqual(asSeen);
  });
}

test("marks the theme that the app knows, and changes it by the arrow keys", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
  await choice(page, "Light").click();
  await expect(choice(page, "Light")).toBeChecked();
  await page.keyboard.press("ArrowRight");
  await expect(choice(page, "Dark")).toBeFocused();
  await expect(choice(page, "Dark")).toBeChecked();
});

test("shows version and region on a phone, inside the window, and gives the focus back", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await openPiece(page, show, { props: known });
  const about = page.getByRole("button", { name: "Version 4.12.0" });
  const heard = await listen(page);
  await about.press("Enter");
  const more = page.getByRole("dialog", { name: "What you are using" });
  await expect(more.getByText("eu-west")).toBeVisible();
  await expect
    .poll(async () => {
      const { x = -1, width = 999 } = (await more.boundingBox()) ?? {};
      return x >= 0 && x + width <= 320;
    })
    .toBe(true);
  await page.keyboard.press("Escape");
  await expect(more).toBeHidden();
  await expect(about).toBeFocused();
  expect(await heard()).toEqual([]);
});

test("gives a finger 44 px for the state, the version and each link", async ({ browser }) => {
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 800 },
  });
  const page = await context.newPage();
  await openPiece(page, show, { props: known });
  const heights = await page
    .locator("footer :is(a, button:not([role=radio]))")
    .evaluateAll((all) =>
      all.map((one) => one.getBoundingClientRect().height).filter((height) => height > 0),
    );
  expect(heights).toHaveLength(5);
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);
  await context.close();
});

test("without scripts: says what the server knew, and shows no switch that does nothing", {
  tag: "@engines",
}, async ({ browser, page }) => {
  await openPiece(page, show, { props: { state: "slow", theme: "dark" } });
  const still = await withoutScripts(browser, page);
  await expect(still.getByRole("link", { name: "Slower than usual" })).toBeVisible();
  await expect(still.getByRole("link", { name: "Help" })).toBeVisible();
  await expect(still.getByRole("radiogroup")).toBeHidden();
  await still.context().close();
});
