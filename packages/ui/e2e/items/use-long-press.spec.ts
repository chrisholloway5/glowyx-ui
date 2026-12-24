import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-long-press");

const calls = (page: Page) => expect(page.getByTestId("calls"));
const link = (page: Page) => page.getByRole("link");

test("holds without opening the link, and a short press opens it", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Page");
  await link(page).click({ delay: 700 });
  await page.waitForTimeout(150);
  await calls(page).toHaveText("start long");
  expect(page.url()).not.toContain("#opened");
  await link(page).click();
  await calls(page).toHaveText("start long start cancel click");
  expect(page.url()).toContain("#opened");
});

test("leaves the right button its menu", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Page");
  await link(page).click({ button: "right" });
  await calls(page).toHaveText("menu");
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  /** A real finger, which scrolls and holds. Only Chromium can be asked to. */
  async function finger(page: Page) {
    const client = await page.context().newCDPSession(page);
    return (type: "touchStart" | "touchMove" | "touchEnd", y = 150) =>
      client.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x: 100, y }],
      });
  }

  test("holds, and nothing is opened when it is lifted", async ({ page }) => {
    await open(page, "Page");
    const touch = await finger(page);
    await touch("touchStart");
    await calls(page).toHaveText("start long");
    await page.waitForTimeout(500);
    await touch("touchEnd");
    await page.waitForTimeout(200);
    await calls(page).toHaveText("start long");
    expect(page.url()).not.toContain("#opened");
  });

  test("scrolls the list, which calls it off", async ({ page }) => {
    await open(page, "Page");
    const touch = await finger(page);
    await touch("touchStart");
    for (const y of [140, 120, 100, 80, 60]) await touch("touchMove", y);
    await touch("touchEnd");
    await page.waitForTimeout(600);
    await calls(page).toHaveText("start cancel");
    expect(await page.getByTestId("list").evaluate((el) => el.scrollTop)).toBeGreaterThan(20);
  });
});
