import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import { needs, wideScrollbars } from "./engines.js";
import { fingersOn } from "./fingers.js";

// Playwright hides them, and a drag of one is a press on what scrolls.
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

const open = fixture("../items/use-click-outside.fixture", wideScrollbars);
const tag = "@engines";

const calls = (page: Page) => expect(page.getByTestId("calls"));
/** Longer than the hook waits for a click that never comes. */
const settle = (page: Page) => page.waitForTimeout(200);

async function middle(page: Page, testId: string) {
  const box = await page.getByTestId(testId).boundingBox();
  if (!box) throw new Error(`${testId} isn't drawn`);
  return { ...box, x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test("lets the press reach its button although the page moves", { tag }, async ({ page }) => {
  await open(page);
  const save = page.getByRole("button", { name: "Save" });
  const before = await save.boundingBox();
  await save.click();
  await expect(page.getByTestId("saved")).toHaveText("1");
  await calls(page).toHaveText("pointerup");
  expect((await save.boundingBox())?.y).toBeLessThan((before?.y ?? 0) - 100);
});

test("counts a Select's list as inside", { tag }, async ({ page }) => {
  await open(page);
  await page.getByRole("combobox").click();
  await page.getByRole("option", { name: "No" }).click();
  await expect(page.getByRole("combobox")).toHaveText("No");
  await settle(page);
  await calls(page).toHaveText("none");
});

test("lets people select text across the border", { tag }, async ({ page }) => {
  await open(page);
  const from = await middle(page, "text");
  const to = await middle(page, "calls");
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 5 });
  await page.mouse.up();
  await settle(page);
  await calls(page).toHaveText("none");
});

test("hears a press into a frame once, and no Tab into it", { tag }, async ({ page }) => {
  await open(page);
  const inFrame = page.frameLocator("iframe").getByRole("button");
  await page.getByRole("button", { name: "Save" }).focus();
  await page.keyboard.press("Tab");
  await settle(page);
  await calls(page).toHaveText("none");
  await page.getByTestId("text").click();
  await inFrame.click();
  await calls(page).toHaveText("blur");
  await inFrame.click();
  await settle(page);
  await calls(page).toHaveText("blur");
});

test("takes a press on a scrollbar for none", async ({ page, browserName }) => {
  needs("scrollbars that take room", browserName);
  await open(page);
  const scroller = page.getByTestId("scroller");
  const bar = await scroller.evaluate((el) => (el as HTMLElement).offsetWidth - el.clientWidth);
  expect(bar).toBeGreaterThan(5);
  await scroller.click({ position: { x: 200 - bar / 2, y: 50 } });
  await settle(page);
  await calls(page).toHaveText("none");
  await scroller.click({ position: { x: 20, y: 50 } });
  await calls(page).toHaveText("pointerup");
});

test("tells when Tab leaves, if it is asked to", async ({ page }) => {
  await open(page);
  await page.getByRole("combobox").focus();
  await page.keyboard.press("Tab");
  await calls(page).toHaveText("none");
  await page.getByRole("button", { name: "Watch the focus" }).click();
  await calls(page).toHaveText("pointerup");
  await page.getByRole("combobox").focus();
  await page.keyboard.press("Tab");
  await calls(page).toHaveText("pointerup focusin");
});

test.describe("by touch", () => {
  test.use({ hasTouch: true });

  test("hears a tap", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Save" }).tap();
    await expect(page.getByTestId("saved")).toHaveText("1");
    await calls(page).toHaveText("pointerup");
  });

  test("lets a finger scroll", async ({ page }) => {
    await open(page);
    const { x, y } = await middle(page, "scroller");
    const glass = await fingersOn(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", ...at: number[]) =>
      glass(
        type,
        at.map((up) => ({ x, y: y - up })),
      );
    await touch("touchStart", 0);
    for (const up of [10, 20, 30, 40, 50]) await touch("touchMove", up);
    await touch("touchEnd");
    await expect
      .poll(() => page.getByTestId("scroller").evaluate((el) => el.scrollTop))
      .toBeGreaterThan(10);
    await settle(page);
    await calls(page).toHaveText("none");
  });
});
