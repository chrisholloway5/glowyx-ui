import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("action-sheet");

const phone = { width: 375, height: 700 };
const desk = { width: 1280, height: 800 };

const triggerOf = (page: Page) => page.locator("[data-slot=action-sheet-trigger]");
const boxOf = (page: Page) => page.locator("[data-mode]");
/** Where something is once the menu or the sheet that holds it has stopped moving. */
async function restOf(part: Locator) {
  await expect
    .poll(() =>
      part.evaluate((el) => {
        const box = el.closest("[data-mode]") ?? el;
        return (
          !box.hasAttribute("data-starting-style") &&
          box.getAnimations({ subtree: true }).every((each) => each.playState !== "running")
        );
      }),
    )
    .toBe(true);
  const box = await part.boundingBox();
  if (!box) throw new Error("It isn't drawn");
  return box;
}

async function show(page: Page, scene: string, size: typeof phone) {
  await page.setViewportSize(size);
  await open(page, scene);
  await triggerOf(page).click();
  await expect(boxOf(page)).toBeVisible();
  return boxOf(page);
}

test("a menu at 1280 px and a sheet at 375 px, and each stays what it is while it is open", {
  tag: "@engines",
}, async ({ page }) => {
  const box = await show(page, "Closed", desk);
  await expect(box).toHaveRole("menu");
  await expect(box.getByText("Report.pdf")).toHaveCount(0);
  const [menu, button] = [await restOf(box), await triggerOf(page).boundingBox()];
  expect(menu.y).toBeCloseTo((button?.y ?? 0) + (button?.height ?? 0) + 4, 0);
  await page.setViewportSize(phone);
  await expect(box).toHaveAttribute("data-mode", "menu");
  await page.keyboard.press("Escape");
  await expect(box).toHaveCount(0);

  await triggerOf(page).click();
  await expect(box).toHaveRole("dialog");
  await expect(box).toHaveAccessibleName("Report.pdf");
  const sheet = await restOf(box);
  expect(sheet.width).toBe(phone.width);
  expect(Math.round(sheet.y + sheet.height)).toBe(phone.height);
  for (const row of ["Rename", "Move Only the owner can."]) {
    const { width, height } = await restOf(page.getByRole("button", { name: row }));
    expect(height).toBeGreaterThanOrEqual(48);
    expect(width).toBeGreaterThan(phone.width - 20);
  }
  await expect(page.getByRole("button", { name: "Rename" })).toHaveCSS("font-size", "16px");
  await page.setViewportSize(desk);
  await expect(box).toHaveAttribute("data-mode", "sheet");
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(box).toHaveCount(0);
  await expect(triggerOf(page)).toBeFocused();
});

test("the arrow keys and letters work in the menu, and an item that is out of use does nothing", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize(desk);
  await open(page, "Closed");
  await triggerOf(page).focus();
  await page.keyboard.press("Enter");
  const item = (name: string) => page.getByRole("menuitem", { name });
  await expect(item("Rename")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(item("Move")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(boxOf(page)).toBeVisible();
  await page.keyboard.press("p");
  const pinned = page.getByRole("menuitemcheckbox", { name: "Pinned" });
  await expect(pinned).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(pinned).toBeChecked();
  await page.keyboard.press("Home");
  await page.keyboard.press("Enter");
  await expect(boxOf(page)).toHaveCount(0);
  await expect(triggerOf(page)).toBeFocused();
  await expect(page.locator("output")).toHaveText("pinned true, rename");
});

test("Tab goes from item to item in the sheet, and the arrow keys through a choice", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize(phone);
  await open(page, "Closed");
  await triggerOf(page).focus();
  await page.keyboard.press("Enter");
  await expect(boxOf(page)).toBeFocused();
  const button = (name: string) => page.getByRole("button", { name });
  await button("Rename").focus();
  await page.keyboard.press("Tab");
  await expect(button("Move")).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  const pinned = page.getByRole("checkbox", { name: "Pinned" });
  // Safari's Tab passes by the link between them.
  await page.keyboard.press("Tab");
  if (!(await pinned.evaluate((el) => el === document.activeElement)))
    await page.keyboard.press("Tab");
  await expect(pinned).toBeFocused();
  await page.keyboard.press("Space");
  await expect(pinned).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("radio", { name: "Name" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: "Date" })).toBeFocused();
  await expect(page.getByRole("radio", { name: "Date" })).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(button("Cancel")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(boxOf(page)).toHaveCount(0);
  await expect(triggerOf(page)).toBeFocused();
  await expect(page.locator("output")).toHaveText("pinned true, date");
});

for (const [name, waits] of [
  ["Rename", true],
  ["Rename at once", false],
] as const) {
  test(`one dialog is left after an item that opens it, and the focus comes back: ${name}`, {
    tag: "@engines",
  }, async ({ page }) => {
    const box = await show(page, "Dialogs", phone);
    await restOf(box);
    await page.evaluate(() => {
      const state = window as unknown as { most: number };
      state.most = 0;
      const look = () => {
        const backdrops = document.querySelectorAll("[data-slot$=backdrop]").length;
        state.most = Math.max(state.most, backdrops);
        requestAnimationFrame(look);
      };
      look();
    });
    await page.getByRole("button", { name, exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Rename the file" });
    await expect(dialog.getByLabel("Name")).toBeFocused();
    await expect(box).toHaveCount(0);
    await expect(page.locator("[data-slot$=backdrop]")).toHaveCount(1);
    const most = await page.evaluate(() => (window as unknown as { most: number }).most);
    if (waits) expect(most).toBe(1);
    await page.keyboard.type("Ada");
    await expect(dialog.getByLabel("Name")).toHaveValue("Ada");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(triggerOf(page)).toBeFocused();
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe(
      "visible",
    );
  });
}

test("a long list scrolls between a header and a button that stay", { tag: "@engines" }, async ({
  page,
}) => {
  const box = await show(page, "Long", phone);
  const header = page.locator("[data-slot=bottom-sheet-header]");
  const before = await restOf(header);
  expect((await restOf(box)).y).toBeGreaterThanOrEqual(20);
  const last = page.getByRole("button", { name: "Folder 30" });
  await expect(last).not.toBeInViewport();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport({ ratio: 1 });
  expect((await header.boundingBox())?.y).toBe(before.y);
  await expect(page.getByRole("button", { name: "Cancel" })).toBeInViewport({ ratio: 1 });
  const sideways = await box.evaluate(
    (el) =>
      [el, ...el.querySelectorAll("*")].filter((part) => part.scrollWidth > part.clientWidth + 1)
        .length,
  );
  expect(sideways).toBe(0);
});

test("with large text on a small phone the whole sheet scrolls, down to its last button", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await open(page, "Long");
  await page.addStyleTag({ content: "html{font-size:200%}" });
  await triggerOf(page).click();
  const box = boxOf(page);
  await restOf(box);
  const cancel = page.getByRole("button", { name: "Cancel" });
  await cancel.scrollIntoViewIfNeeded();
  await expect(cancel).toBeInViewport({ ratio: 1 });
  // Nothing comes after it.
  const [end, height] = await box.evaluate((el) => [el.scrollHeight, el.clientHeight]);
  const foot = await page.locator("[data-slot=bottom-sheet-footer]").boundingBox();
  expect(end ?? 0).toBeGreaterThan(height ?? 0);
  await box.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await expect
    .poll(async () =>
      Math.round((await page.locator("[data-slot=bottom-sheet-footer]").boundingBox())?.y ?? 0),
    )
    .toBe(600 - Math.round(foot?.height ?? 0));
  expect(await box.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});

for (const [name, size, mode] of [
  ["phone", phone, "sheet"],
  ["desk", desk, "menu"],
] as const) {
  test(`one that starts open wakes up in the right form: ${name}`, async ({ page }) => {
    await page.setViewportSize(size);
    await open(page, "Open");
    await expect(boxOf(page)).toHaveAttribute("data-mode", mode);
    await restOf(boxOf(page));
    await expect(boxOf(page)).toBeInViewport({ ratio: 1 });
  });
}

test.describe("under a finger", () => {
  test.use({ hasTouch: true, viewport: phone });

  test("a tap chooses, and a second one on the way out does nothing", async ({ page }) => {
    await open(page, "Closed");
    await triggerOf(page).tap();
    const item = page.getByRole("button", { name: "Rename" });
    const { x, y } = await restOf(item);
    await page.touchscreen.tap(x + 40, y + 20);
    await page.touchscreen.tap(x + 40, y + 30);
    await expect(boxOf(page)).toHaveCount(0);
    await expect(page.locator("output")).toHaveText("rename");
  });

  test("a swipe that starts on an item closes the sheet and chooses nothing", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "Only Chromium lets a test move a finger");
    await open(page, "Closed");
    await triggerOf(page).tap();
    const { x, y } = await restOf(page.getByRole("button", { name: "Rename" }));
    const cdp = await page.context().newCDPSession(page);
    const finger = (type: "touchStart" | "touchMove" | "touchEnd", down?: number) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: down === undefined ? [] : [{ x: x + 60, y: y + 20 + down }],
      });
    await finger("touchStart", 0);
    for (let down = 10; down <= 60; down += 10) await finger("touchMove", down);
    // It follows the finger.
    const { y: lower } = (await page.getByRole("button", { name: "Rename" }).boundingBox()) ?? {
      y: 0,
    };
    expect(lower).toBeGreaterThan(y + 30);
    for (let down = 70; down <= 300; down += 10) await finger("touchMove", down);
    await finger("touchEnd");
    await expect(boxOf(page)).toHaveCount(0);
    await expect(page.locator("output")).toHaveText("");
  });
});
