import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

// Headless Chromium hides scrollbars, and one of these tests is about the room they take.
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

const open = fixture("../items/use-text-fit.fixture");

/** The width of a text against the room between the paddings of its box. */
const part = (page: Page, id: string) =>
  page.getByTestId(id).evaluate((box) => {
    const range = document.createRange();
    range.selectNodeContents(box.querySelector("p") as HTMLElement);
    const style = getComputedStyle(box);
    const room =
      box.clientWidth -
      Number.parseFloat(style.paddingLeft) -
      Number.parseFloat(style.paddingRight);
    return range.getBoundingClientRect().width / room;
  });

test("fills the room between the paddings, with spacing in px too, and leaves no copy", async ({
  page,
}) => {
  await open(page);
  expect(await part(page, "spaced")).toBeGreaterThan(0.98);
  expect(await part(page, "spaced")).toBeLessThanOrEqual(1);
  await expect(page.locator("p")).toHaveCount(2);
  await expect(page.locator("[inert]")).toHaveCount(0);
});

test("comes to rest when its own size brings the page's scrollbar", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "firefox", "Its scrollbars lie over the page here and take no room.");
  // Scrollbars that take room, and a page that only just needs one.
  await page.setViewportSize({ width: 700, height: 330 });
  await open(page, {
    host: "body{margin:0;font-family:Arial!important}html{overflow-y:auto}::-webkit-scrollbar{width:40px}::-webkit-scrollbar-thumb{background:gray}",
  });
  // On the way are heights at which the text brings a scrollbar, and without its room loses it again.
  const bars = new Map<number, boolean>();
  for (let height = 330; height <= 510; height += 10) {
    await page.setViewportSize({ width: 700, height });
    await page.waitForTimeout(250);
    const drawn = await page.evaluate(() => window.sizes.length);
    await page.waitForTimeout(150);
    expect(await page.evaluate(() => window.sizes.length), `at ${height}px`).toBe(drawn);
    // Never wider than the room, and never much narrower than the scrollbar leaves it.
    expect(await part(page, "loop"), `at ${height}px`).toBeLessThanOrEqual(1);
    expect(await part(page, "loop"), `at ${height}px`).toBeGreaterThan(0.93);
    bars.set(
      height,
      await page.evaluate(() => document.documentElement.clientWidth < window.innerWidth),
    );
  }
  expect(new Set(bars.values()).size, JSON.stringify([...bars])).toBe(2);
  // Two or three for each time the scrollbar comes or goes.
  expect(await page.evaluate(() => window.sizes.length)).toBeLessThan(20);
});

test("measures again when a font arrives", async ({ page }) => {
  await open(page);
  const before = await page.evaluate(() => window.sizes.at(-1));
  // A local font under a new name, so that nothing has to be fetched.
  await page.evaluate(async () => {
    (document.querySelector("[data-testid=loop]") as HTMLElement).style.fontFamily = "Late, serif";
    const face = new FontFace("Late", "local('Courier New'), local('Liberation Mono')");
    document.fonts.add(face);
    await face.load();
  });
  await expect.poll(() => page.evaluate(() => window.sizes.at(-1))).not.toBe(before);
  await expect.poll(() => part(page, "loop")).toBeGreaterThan(0.98);
  expect(await part(page, "loop")).toBeLessThanOrEqual(1);
});
