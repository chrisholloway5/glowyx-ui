import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("sidebar");
test.use({ viewport: { width: 1000, height: 600 } });
const phone = { width: 360, height: 640 };

const panel = (page: Page, name = "main") =>
  page.locator(`[data-slot=sidebar][data-name=${name}] > [data-slot=sidebar-panel]`);
const trigger = (page: Page) => page.getByRole("button", { name: "Toggle sidebar" });
const boxOf = async (page: Page, selector: string) => {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`${selector} isn't there`);
  return box;
};
const mainLeft = async (page: Page) => Math.round((await boxOf(page, "main")).x);

test("a phone gets a page without the column from the server", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize(phone);
  await open(page, "Basic", { hydrate: "never" });
  expect(await mainLeft(page)).toBe(0);
  await expect(panel(page)).toBeHidden();
  await expect(trigger(page)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(phone.width);
});

test("nothing moves when a wide page comes to life", async ({ page }) => {
  await open(page, "TwoSides", { hydrate: "never" });
  const before = [await mainLeft(page), (await boxOf(page, "main")).width];
  await open(page, "TwoSides");
  expect([await mainLeft(page), (await boxOf(page, "main")).width]).toEqual(before);
});

test("the drawer takes the focus, keeps it, and gives it back", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize(phone);
  await open(page, "Basic");
  await trigger(page).click();
  const drawer = page.getByRole("dialog", { name: "Shop" });
  await expect(drawer).toBeFocused();
  await expect.poll(async () => (await drawer.boundingBox())?.x).toBe(0);
  await expect(page.locator("main")).toHaveAttribute("inert", "");
  await page.getByRole("button", { name: "Close" }).click();
  await expect(panel(page)).toBeHidden();
  await expect(trigger(page)).toBeFocused();

  await trigger(page).press("Enter");
  await expect(drawer).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(panel(page)).toBeHidden();
  await expect(trigger(page)).toBeFocused();
});

test("a press beside the drawer or on a link in it closes it", async ({ page }) => {
  await page.setViewportSize(phone);
  await open(page, "Basic");
  await trigger(page).click();
  await page.mouse.click(phone.width - 10, 400);
  await expect(panel(page)).toBeHidden();
  await trigger(page).click();
  await page.getByRole("link", { name: "Orders" }).click();
  await expect(panel(page)).toBeHidden();
});

test("a window that grows shows the column and lets go of the page", async ({ page }) => {
  await page.setViewportSize(phone);
  await open(page, "Basic");
  await trigger(page).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.setViewportSize({ width: 1000, height: 600 });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect.poll(() => mainLeft(page)).toBe(256);
  await expect(page.locator("main")).not.toHaveAttribute("inert", "");
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("");
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true, viewport: phone });
  test("a swipe pushes the drawer out, and a short one doesn't", async ({ page }) => {
    await open(page, "Basic");
    await trigger(page).tap();
    await expect(page.getByRole("dialog")).toBeFocused();
    const swipe = (by: number) =>
      panel(page).evaluate((element, distance) => {
        const send = (type: string, x: number, timeStamp: number) => {
          const event = new PointerEvent(type, {
            pointerId: 7,
            pointerType: "touch",
            isPrimary: true,
            bubbles: true,
            clientX: x,
            clientY: 300,
          });
          Object.defineProperty(event, "timeStamp", { value: timeStamp });
          element.dispatchEvent(event);
        };
        element.setPointerCapture = () => {};
        send("pointerdown", 200, 1000);
        send("pointermove", 200 - distance / 2, 1300);
        send("pointermove", 200 - distance, 1600);
        send("pointerup", 200 - distance, 1700);
      }, by);
    await swipe(40);
    await expect(page.getByRole("dialog")).toBeVisible();
    await swipe(140);
    await expect(panel(page)).toBeHidden();
  });
});

test("the column folds, and its links are out of reach then", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Basic");
  expect(await mainLeft(page)).toBe(256);
  await page.keyboard.press("ControlOrMeta+b");
  await expect.poll(() => mainLeft(page)).toBe(0);
  await expect(panel(page)).toBeHidden();
  await page.keyboard.press("ControlOrMeta+b");
  await expect.poll(() => mainLeft(page)).toBe(256);
  await expect(page.getByRole("link", { name: "Orders" })).toBeVisible();
});

test("it stays in view below a bar while the page scrolls", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "UnderBar");
  await page.evaluate(() => scrollTo(0, 900));
  const box = await panel(page).boundingBox();
  expect(box?.y).toBe(60);
  expect(box?.height).toBe(540);
});

test("start is on the right in right-to-left text", async ({ page }) => {
  await open(page, "Basic", { dir: "rtl" });
  const box = await panel(page).boundingBox();
  const width = await page.evaluate(() => document.documentElement.clientWidth);
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBe(width);
  await trigger(page).click();
  await expect(panel(page)).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
});

test("folded to icons no icon is cut off, and the end side folds without a wider page", async ({
  page,
}) => {
  await open(page, "TwoSides");
  const strip = await panel(page).boundingBox();
  for (const link of await panel(page).getByRole("link").all()) {
    const box = await link.boundingBox();
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual((strip?.width ?? 0) + 0.5);
    expect(box?.width).toBeGreaterThanOrEqual(24);
  }
  const width = await page.evaluate(() => document.documentElement.clientWidth);
  await page.getByRole("button", { name: "Toggle details" }).click();
  await expect(panel(page, "details")).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
});

test("dragging the rail resizes it, folds it, and is remembered", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Resizable");
  const rail = page.getByRole("separator", { name: "Resize sidebar" });
  const drag = async (to: number) => {
    const box = await rail.boundingBox();
    await page.mouse.move((box?.x ?? 0) + (box?.width ?? 0) / 2, 300);
    await page.mouse.down();
    await page.mouse.move(to, 300, { steps: 4 });
    await page.mouse.up();
  };
  await drag(300);
  // The rail says it at once. The page beside it glides there on the last step.
  const width = Number(await rail.getAttribute("aria-valuenow"));
  expect(width).toBeGreaterThan(290);
  expect(width).toBeLessThan(310);
  await expect.poll(() => mainLeft(page)).toBe(width);
  await page.reload();
  await expect.poll(() => mainLeft(page)).toBe(width);
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });

  await rail.dblclick();
  await expect.poll(() => mainLeft(page)).toBe(240);
  await rail.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => mainLeft(page)).toBe(250);
  await drag(20);
  await expect.poll(() => mainLeft(page)).toBe(0);
});

test("a pointer at the edge brings a closed one up over the page", async ({ page }) => {
  await open(page, "Peeking");
  await expect(panel(page)).toBeHidden();
  await page.mouse.move(2, 300);
  await expect(page.getByRole("link", { name: "Orders" })).toBeVisible();
  expect(await mainLeft(page)).toBe(0);
  await page.mouse.move(700, 300);
  await expect(panel(page)).toBeHidden();
});

test("goes again when the pointer leaves just as the rows take the place of the icons", async ({
  page,
}) => {
  // Only Chromium can lose sight of the pointer here, and only when the next move comes before it has looked
  // what is under the pointer now. The page is busy as the sidebar comes up, which brings that order about in
  // some of the rounds.
  test.slow();
  let came = 0;
  for (let round = 0; round < 10; round += 1) {
    await open(page, "PeekingIcons");
    const sidebar = page.locator("[data-slot=sidebar]");
    await sidebar.evaluate((el) =>
      new MutationObserver((_, observer) => {
        observer.disconnect();
        document.documentElement.dataset.came = "";
        const start = performance.now();
        while (performance.now() - start < 100);
      }).observe(el, { attributeFilter: ["data-peek"] }),
    );
    const icon = await boxOf(page, "[data-slot=sidebar] li:first-child a");
    await page.mouse.move(icon.x + icon.width / 2, icon.y + icon.height / 2);
    await page.waitForTimeout(200);
    await page.mouse.move(700, 300);
    // Asked before the pointer left, it would give the browser the time to look.
    if (await page.evaluate(() => "came" in document.documentElement.dataset)) came += 1;
    await expect(sidebar).not.toHaveAttribute("data-peek", { timeout: 2000 });
  }
  expect(came).toBeGreaterThan(5);
});

for (const scene of ["PeekingDialog", "PeekingIconsDialog"]) {
  test(`goes when a dialog that was opened from it has closed: ${scene}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, scene);
    const sidebar = page.locator("[data-slot=sidebar]");
    const settings = page.getByRole("button", { name: "Settings" });
    const dialog = page.getByRole("dialog");
    await page.mouse.move(2, 300);
    await settings.click();
    await expect(dialog).toBeVisible();
    // Beside the dialog and beside the sidebar: over what lies between the dialog and the page.
    await page.mouse.move(960, 560);
    await page.waitForTimeout(500);
    await expect(sidebar).toHaveAttribute("data-peek");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await page.mouse.move(940, 540);
    await expect(sidebar).not.toHaveAttribute("data-peek", { timeout: 2000 });

    // And it stays while the pointer goes from it to the dialog and back.
    await page.mouse.move(2, 300);
    await settings.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await page.waitForTimeout(500);
    await expect(sidebar).toHaveAttribute("data-peek");
  });
}
